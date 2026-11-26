const JSON_HEADERS = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff'
};

let cachedGoogleToken = '';
let googleTokenExpiresAt = 0;

function jsonResponse(body, status = 200) {
    return new Response(JSON.stringify(body), { status, headers: JSON_HEADERS });
}

function cleanText(value, field, maxLength, required = false) {
    if (typeof value !== 'string') {
        throw new Error(`${field} must be text.`);
    }
    const cleaned = value
        .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
        .trim();
    if (cleaned.length > maxLength) {
        throw new Error(`${field} is too long.`);
    }
    if (required && !cleaned) {
        throw new Error(`${field} is required.`);
    }
    return cleaned;
}

async function readBoundedBody(request, maxBytes) {
    if (!request.body) {
        return '';
    }

    const reader = request.body.getReader();
    const chunks = [];
    let totalBytes = 0;

    while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        totalBytes += value.byteLength;
        if (totalBytes > maxBytes) {
            await reader.cancel();
            throw new RangeError('The support request is too large.');
        }
        chunks.push(value);
    }

    const body = new Uint8Array(totalBytes);
    let offset = 0;
    chunks.forEach((chunk) => {
        body.set(chunk, offset);
        offset += chunk.byteLength;
    });
    return new TextDecoder().decode(body);
}

function base64Url(value) {
    const bytes = typeof value === 'string' ? new TextEncoder().encode(value) : new Uint8Array(value);
    let binary = '';
    bytes.forEach((byte) => { binary += String.fromCharCode(byte); });
    return btoa(binary).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}

function decodePrivateKey(pem) {
    const body = pem
        .replace(/\\n/g, '\n')
        .replace(/-----BEGIN PRIVATE KEY-----/g, '')
        .replace(/-----END PRIVATE KEY-----/g, '')
        .replace(/\s/g, '');
    const binary = atob(body);
    return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

async function getGoogleAccessToken(env) {
    if (cachedGoogleToken && Date.now() < googleTokenExpiresAt - 60_000) {
        return cachedGoogleToken;
    }

    const now = Math.floor(Date.now() / 1000);
    const jwtHeader = base64Url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
    const jwtClaims = base64Url(JSON.stringify({
        iss: env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
        scope: 'https://www.googleapis.com/auth/spreadsheets',
        aud: 'https://oauth2.googleapis.com/token',
        iat: now,
        exp: now + 3600
    }));
    const unsignedToken = `${jwtHeader}.${jwtClaims}`;
    const signingKey = await crypto.subtle.importKey(
        'pkcs8',
        decodePrivateKey(env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY),
        { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
        false,
        ['sign']
    );
    const signature = await crypto.subtle.sign(
        'RSASSA-PKCS1-v1_5',
        signingKey,
        new TextEncoder().encode(unsignedToken)
    );
    const assertion = `${unsignedToken}.${base64Url(signature)}`;

    const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
            grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
            assertion
        })
    });
    if (!tokenResponse.ok) {
        console.error('Google OAuth token request failed:', tokenResponse.status);
        throw new Error('The support spreadsheet is temporarily unavailable.');
    }

    const tokenData = await tokenResponse.json();
    if (typeof tokenData.access_token !== 'string' || typeof tokenData.expires_in !== 'number') {
        console.error('Google OAuth returned an invalid token response.');
        throw new Error('The support spreadsheet is temporarily unavailable.');
    }
    cachedGoogleToken = tokenData.access_token;
    googleTokenExpiresAt = Date.now() + tokenData.expires_in * 1000;
    return cachedGoogleToken;
}

async function verifyTurnstile(token, request, env) {
    const verification = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
            secret: env.TURNSTILE_SECRET_KEY,
            response: token
        })
    });
    if (!verification.ok) {
        console.error('Turnstile verification request failed:', verification.status);
        return false;
    }

    const result = await verification.json();
    const hostname = new URL(request.url).hostname;
    return result.success === true
        && result.hostname === hostname
        && result.action === 'support_ticket';
}

export async function onRequestPost({ request, env }) {
    const origin = request.headers.get('Origin');
    if (!origin || origin !== new URL(request.url).origin) {
        return jsonResponse({ error: 'Request origin could not be verified.' }, 403);
    }
    const contentType = request.headers.get('Content-Type')?.split(';', 1)[0].trim().toLowerCase();
    if (contentType !== 'application/json') {
        return jsonResponse({ error: 'Submit the request as JSON.' }, 415);
    }
    const contentLength = Number(request.headers.get('Content-Length') || 0);
    if (contentLength > 8192) {
        return jsonResponse({ error: 'The support request is too large.' }, 413);
    }

    const requiredSettings = [
        'GOOGLE_SERVICE_ACCOUNT_EMAIL',
        'GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY',
        'GOOGLE_SPREADSHEET_ID',
        'TURNSTILE_SECRET_KEY'
    ];
    if (requiredSettings.some((setting) => !env[setting])) {
        return jsonResponse({ error: 'Support requests are not configured on this site.' }, 503);
    }

    let rawBody;
    try {
        rawBody = await readBoundedBody(request, 8192);
    } catch (error) {
        return jsonResponse({
            error: error instanceof RangeError ? error.message : 'The support request could not be read.'
        }, error instanceof RangeError ? 413 : 400);
    }

    let input;
    try {
        input = JSON.parse(rawBody);
    } catch {
        return jsonResponse({ error: 'The support request is not valid JSON.' }, 400);
    }
    if (!input || Array.isArray(input) || typeof input !== 'object') {
        return jsonResponse({ error: 'The support request has an invalid format.' }, 400);
    }

    const allowedFields = new Set([
        'wallet', 'address', 'transaction', 'issue', 'consent', 'turnstileToken', 'website'
    ]);
    if (Object.keys(input).some((field) => !allowedFields.has(field))) {
        return jsonResponse({ error: 'The support request contains unsupported fields.' }, 422);
    }
    if (input.website) {
        return jsonResponse({ error: 'The support request could not be accepted.' }, 400);
    }
    if (input.consent !== true) {
        return jsonResponse({ error: 'Confirm the support data notice before submitting.' }, 422);
    }

    let ticket;
    try {
        ticket = {
            id: crypto.randomUUID(),
            createdAt: new Date().toISOString(),
            wallet: cleanText(input.wallet ?? '', 'Wallet', 80, true),
            address: cleanText(input.address ?? '', 'Public address', 160),
            transaction: cleanText(input.transaction ?? '', 'Transaction ID', 180),
            issue: cleanText(input.issue ?? '', 'Issue description', 1000, true)
        };
    } catch (error) {
        return jsonResponse({ error: error instanceof Error ? error.message : 'A support field is invalid.' }, 422);
    }

    let turnstileToken;
    try {
        turnstileToken = cleanText(input.turnstileToken ?? '', 'Verification token', 2048, true);
    } catch (error) {
        return jsonResponse({ error: error instanceof Error ? error.message : 'Spam check is required.' }, 422);
    }

    let verified;
    try {
        verified = await verifyTurnstile(turnstileToken, request, env);
    } catch (error) {
        console.error('Turnstile verification request failed:', error instanceof Error ? error.message : 'Unknown error');
        return jsonResponse({ error: 'Spam protection is temporarily unavailable. Please try again.' }, 502);
    }
    if (!verified) {
        return jsonResponse({ error: 'Spam verification failed. Please retry the challenge.' }, 403);
    }

    try {
        const accessToken = await getGoogleAccessToken(env);
        const sheetName = (env.GOOGLE_SHEET_TAB || 'Support tickets').replace(/'/g, "''");
        const range = encodeURIComponent(`'${sheetName}'!A:G`);
        const appendUrl = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(env.GOOGLE_SPREADSHEET_ID)}/values/${range}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`;
        const appendResponse = await fetch(appendUrl, {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${accessToken}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                majorDimension: 'ROWS',
                values: [[
                    ticket.createdAt,
                    ticket.id,
                    ticket.wallet,
                    ticket.address,
                    ticket.transaction,
                    ticket.issue,
                    'Yes'
                ]]
            })
        });
        if (!appendResponse.ok) {
            console.error('Google Sheets append failed:', appendResponse.status);
            return jsonResponse({ error: 'The support spreadsheet could not save your request. Please try again.' }, 502);
        }
    } catch (error) {
        console.error('Support spreadsheet request failed:', error instanceof Error ? error.message : 'Unknown error');
        return jsonResponse({ error: 'The support spreadsheet is temporarily unavailable. Please try again.' }, 502);
    }

    return jsonResponse({ id: ticket.id, createdAt: ticket.createdAt }, 201);
}
