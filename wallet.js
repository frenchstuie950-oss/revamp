const walletOptions = document.getElementById('wallet-options');
const walletStatus = document.getElementById('wallet-status');
const walletEmpty = document.getElementById('wallet-empty');
const connectionCard = document.getElementById('connection-card');
const connectedName = document.getElementById('connected-name');
const connectedAddress = document.getElementById('connected-address');
const connectedNetwork = document.getElementById('connected-network');
const hideAddressButton = document.getElementById('hide-address');
const ticketWalletValue = document.getElementById('ticket-wallet');
const ticketWalletTrigger = document.getElementById('ticket-wallet-trigger');
const ticketWalletLabel = document.getElementById('ticket-wallet-label');
const ticketWalletLogo = document.getElementById('ticket-wallet-logo');
const walletPickerMenu = document.getElementById('wallet-picker-menu');
const walletPickerSearch = document.getElementById('wallet-picker-search');
const walletPickerOptions = document.getElementById('wallet-picker-options');
const walletPickerEmpty = document.getElementById('wallet-picker-empty');
const supportDraftForm = document.getElementById('support-draft-form');
const ticketPreview = document.getElementById('ticket-preview');
const ticketDraft = document.getElementById('ticket-draft');
const copyTicketButton = document.getElementById('copy-ticket');
const copyStatus = document.getElementById('copy-status');
const submitTicketButton = document.getElementById('submit-ticket');
const submitStatus = document.getElementById('submit-status');
const turnstileContainer = document.getElementById('turnstile-widget');
const detectedWallets = [];
let currentConnection = null;
let turnstileWidgetId = null;
let turnstileToken = '';

const walletNames = [
    'MetaMask', 'Trust Wallet', 'Coinbase Wallet', 'Xumm', 'Cardano', 'Daedalus',
    'Yoroi', 'CCVault', 'Gero', 'Nami', 'Solana', 'Phantom', 'Solflare', 'Sollet',
    'Solong', 'Exodus', 'Avalanche', 'Velas', 'Crypto.com', 'Blockchain',
    'Binance Smart Chain', 'SafePal', 'Argent', 'Fortmatic', 'Aktionariat',
    'Keyring Pro', 'BitKeep', 'SparkPoint', 'OwnBit', 'Infinity Wallet', 'Torus',
    'Nash', 'BitPay', 'imToken', 'Ambire', 'ApolloX', 'Bitski', 'BobaBlocks',
    'Crossmint', 'Defiant', 'Fireblocks', 'Kryptogo', 'Ledger', 'Now', 'Nufinetes',
    'OneKey', 'Paper', 'Pier', 'Prema', 'Rice', 'SafeMoon', 'SecuX', 'Sequence',
    'Tokenary', 'Unipass', 'Venly', 'Verso', 'Wallet3', 'Polkadot', 'Filecoin',
    'IOST', 'Qtum', 'Algorand', 'VeChain', 'Tezos', 'Stellar', 'Tron', 'Terra',
    'Cosmos', 'Metis', 'Optimism', 'Injective', 'Other / Not listed'
];

const walletLogos = {
    'MetaMask': 'meta.png',
    'Trust Wallet': 'trust.png',
    'Coinbase Wallet': 'coinbase.png',
    'Xumm': 'xumm.svg',
    'Cardano': 'cardano.png',
    'Daedalus': 'daedalus.png',
    'Yoroi': 'yoroi.png',
    'CCVault': 'ccvault.png',
    'Gero': 'gero.jpg',
    'Nami': 'nami.png',
    'Solana': 'solana.png',
    'Phantom': 'phantom.jpg',
    'Solflare': 'solflare.png',
    'Sollet': 'sollet.png',
    'Solong': 'solong.jpg',
    'Exodus': 'exodus.png',
    'Avalanche': 'avalanche.png',
    'Velas': 'velas.png',
    'Crypto.com': 'crypto.png',
    'Blockchain': 'blockchain.png',
    'Binance Smart Chain': 'bsc.png',
    'SafePal': 'safepal.png',
    'Argent': 'argent.jpg',
    'Fortmatic': 'formatic.png',
    'Aktionariat': 'aktionariat.png',
    'Keyring Pro': 'keyringpro.png',
    'BitKeep': 'bitkeep.png',
    'SparkPoint': 'sparkpoint.png',
    'OwnBit': 'ownbit.png',
    'Infinity Wallet': 'infinity-wallet.png',
    'Torus': 'torus.jpg',
    'Nash': 'nash.jpg',
    'BitPay': 'bitpay.jpg',
    'imToken': 'imtoken.png',
    'Ambire': 'ambire.png',
    'ApolloX': 'apollox.png',
    'Bitski': 'bitski.png',
    'BobaBlocks': 'bobablocks.png',
    'Crossmint': 'crossmint.png',
    'Defiant': 'defiant.png',
    'Fireblocks': 'fireblocks.jpg',
    'Kryptogo': 'kryptogo.png',
    'Ledger': 'ledger.png',
    'Now': 'now.png',
    'Nufinetes': 'nufinetes.png',
    'OneKey': 'onekey.png',
    'Paper': 'paper.png',
    'Pier': 'pier.png',
    'Prema': 'prema.png',
    'Rice': 'rice.jpg',
    'SafeMoon': 'safemoon.jpg',
    'SecuX': 'secux.jpg',
    'Sequence': 'sequence.png',
    'Tokenary': 'tokenary.jpg',
    'Unipass': 'unipass.jpg',
    'Venly': 'venly.jpg',
    'Verso': 'verso.png',
    'Wallet3': 'wallet3.png',
    'Polkadot': 'polkadot.png',
    'Filecoin': 'filecoin.png',
    'IOST': 'iost.png',
    'Qtum': 'qtum.png',
    'Algorand': 'algorand.png',
    'VeChain': 'vechain.png',
    'Tezos': 'tezos.png',
    'Stellar': 'stellar.png',
    'Tron': 'tron.webp',
    'Terra': 'terra.png',
    'Cosmos': 'cosmos.jpg',
    'Metis': 'metis.jpeg',
    'Optimism': 'Optimism.png',
    'Injective': 'Injective.png',
    'Other / Not listed': 'other.jpg'
};

function setWalletPickerOpen(open) {
    walletPickerMenu.hidden = !open;
    ticketWalletTrigger.setAttribute('aria-expanded', String(open));
    if (open) {
        walletPickerSearch.value = '';
        renderWalletOptions();
        walletPickerSearch.focus();
    }
}

function selectWallet(name) {
    ticketWalletValue.value = name;
    ticketWalletLabel.textContent = name || 'Choose your wallet';
    ticketWalletTrigger.setAttribute('aria-label', name ? `Wallet: ${name}` : 'Choose your wallet');
    ticketWalletLogo.hidden = !name;
    if (name) ticketWalletLogo.src = walletLogos[name];
    setWalletPickerOpen(false);
    renderWalletOptions();
    submitStatus.textContent = '';
    submitStatus.removeAttribute('data-error');
}

function renderWalletOptions() {
    const query = walletPickerSearch.value.trim().toLocaleLowerCase();
    const matchingWallets = walletNames.filter((name) => name.toLocaleLowerCase().includes(query));
    walletPickerOptions.replaceChildren();

    matchingWallets.forEach((name) => {
        const option = document.createElement('button');
        option.type = 'button';
        option.className = 'wallet-picker-option';
        option.setAttribute('role', 'option');
        option.setAttribute('aria-selected', String(ticketWalletValue.value === name));
        option.addEventListener('click', () => selectWallet(name));

        const logo = document.createElement('img');
        logo.src = walletLogos[name];
        logo.alt = '';
        logo.loading = 'lazy';
        logo.onerror = () => {
            logo.hidden = true;
        };

        const label = document.createElement('span');
        label.textContent = name;
        option.append(logo, label);
        walletPickerOptions.append(option);
    });

    walletPickerEmpty.hidden = matchingWallets.length > 0;
}

ticketWalletTrigger.addEventListener('click', () => {
    setWalletPickerOpen(walletPickerMenu.hidden);
});

walletPickerSearch.addEventListener('input', renderWalletOptions);
walletPickerSearch.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown') {
        event.preventDefault();
        walletPickerOptions.querySelector('button')?.focus();
    } else if (event.key === 'Escape') {
        setWalletPickerOpen(false);
        ticketWalletTrigger.focus();
    }
});

walletPickerOptions.addEventListener('keydown', (event) => {
    const options = [...walletPickerOptions.querySelectorAll('button')];
    const currentIndex = options.indexOf(document.activeElement);
    let nextIndex;
    if (event.key === 'ArrowDown') nextIndex = Math.min(currentIndex + 1, options.length - 1);
    else if (event.key === 'ArrowUp') nextIndex = Math.max(currentIndex - 1, 0);
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = options.length - 1;
    else if (event.key === 'Escape') {
        setWalletPickerOpen(false);
        ticketWalletTrigger.focus();
        return;
    } else {
        return;
    }

    event.preventDefault();
    options[nextIndex]?.focus();
});

document.addEventListener('pointerdown', (event) => {
    if (!document.getElementById('wallet-picker').contains(event.target)) {
        setWalletPickerOpen(false);
    }
});

renderWalletOptions();

function addWallet(name, provider, network) {
    if (!provider || detectedWallets.some((wallet) => wallet.provider === provider)) return;
    detectedWallets.push({ name, provider, network });
}

function fallbackEthereumName(provider) {
    if (provider.isMetaMask) return 'MetaMask';
    if (provider.isCoinbaseWallet) return 'Coinbase Wallet';
    if (provider.isRabby) return 'Rabby Wallet';
    return 'Browser wallet';
}

window.addEventListener('eip6963:announceProvider', (event) => {
    const announced = event.detail;
    if (announced?.provider?.request) {
        addWallet(announced.info?.name || 'EVM wallet', announced.provider, 'evm');
        renderWallets();
    }
});

window.dispatchEvent(new Event('eip6963:requestProvider'));

if (window.ethereum?.providers?.length) {
    window.ethereum.providers.forEach((provider) => {
        addWallet(fallbackEthereumName(provider), provider, 'evm');
    });
} else if (window.ethereum?.request) {
    addWallet(fallbackEthereumName(window.ethereum), window.ethereum, 'evm');
}

const solanaWallets = [
    ['Phantom', window.phantom?.solana],
    ['Solflare', window.solflare],
    ['Solana wallet', window.solana]
];
solanaWallets.forEach(([name, provider]) => {
    if (provider?.connect) addWallet(name, provider, 'solana');
});

function setConnected(wallet, address, network) {
    currentConnection = { wallet, address };
    connectedName.textContent = `${wallet.name} connected`;
    connectedAddress.textContent = address;
    connectedNetwork.textContent = network;
    connectionCard.hidden = false;
    walletStatus.textContent = 'Connected to this page. No signature or transaction was requested.';
}

function renderWallets() {
    walletOptions.replaceChildren();

    detectedWallets.forEach((wallet) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'wallet-option';
        button.addEventListener('click', () => connectWallet(wallet, button));

        const icon = document.createElement('span');
        icon.className = 'wallet-option-icon';
        icon.setAttribute('aria-hidden', 'true');
        icon.textContent = wallet.name.slice(0, 1).toUpperCase();

        const name = document.createElement('span');
        name.className = 'wallet-option-name';
        name.textContent = wallet.name;

        const arrow = document.createElement('span');
        arrow.className = 'wallet-option-arrow';
        arrow.setAttribute('aria-hidden', 'true');
        arrow.textContent = '→';

        button.append(icon, name, arrow);
        walletOptions.append(button);
    });

    walletEmpty.hidden = detectedWallets.length > 0;
    walletStatus.textContent = detectedWallets.length
        ? `${detectedWallets.length} compatible wallet${detectedWallets.length === 1 ? '' : 's'} found`
        : 'No compatible wallet detected';
}

async function connectWallet(wallet, button) {
    button.disabled = true;
    walletStatus.textContent = `Approve the connection in ${wallet.name}.`;

    try {
        if (wallet.network === 'evm') {
            const accounts = await wallet.provider.request({ method: 'eth_requestAccounts' });
            if (!Array.isArray(accounts) || !accounts[0]) {
                throw new Error('The wallet did not return an account.');
            }
            const chainId = await wallet.provider.request({ method: 'eth_chainId' });
            setConnected(wallet, accounts[0], `EVM network ${chainId}`);
            wallet.provider.on?.('accountsChanged', (updatedAccounts) => {
                if (currentConnection?.wallet.provider !== wallet.provider) return;
                if (updatedAccounts?.[0]) {
                    setConnected(wallet, updatedAccounts[0], connectedNetwork.textContent);
                } else {
                    currentConnection = null;
                    connectionCard.hidden = true;
                    walletStatus.textContent = 'Wallet disconnected from this page.';
                }
            });
            wallet.provider.on?.('chainChanged', (chainId) => {
                if (currentConnection?.wallet.provider === wallet.provider) {
                    connectedNetwork.textContent = `EVM network ${chainId}`;
                }
            });
        } else {
            const result = await wallet.provider.connect();
            const address = result?.publicKey?.toString() || wallet.provider.publicKey?.toString();
            if (!address) {
                throw new Error('The wallet did not return a public address.');
            }
            setConnected(wallet, address, 'Solana');
            wallet.provider.on?.('disconnect', () => {
                if (currentConnection?.wallet.provider === wallet.provider) {
                    currentConnection = null;
                    connectionCard.hidden = true;
                    walletStatus.textContent = 'Wallet disconnected from this page.';
                }
            });
        }
    } catch (error) {
        walletStatus.textContent = error?.code === 4001
            ? 'Connection request declined in your wallet.'
            : `Could not connect: ${error instanceof Error ? error.message : 'Wallet request failed.'}`;
    } finally {
        button.disabled = false;
    }
}

hideAddressButton.addEventListener('click', () => {
    currentConnection = null;
    connectionCard.hidden = true;
    walletStatus.textContent = 'Address hidden on this page. To revoke site access, manage connected sites in your wallet.';
});

supportDraftForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!ticketWalletValue.value) {
        submitStatus.dataset.error = 'true';
        submitStatus.textContent = 'Choose a wallet before sending your request.';
        setWalletPickerOpen(true);
        return;
    }

    if (!turnstileToken) {
        submitStatus.dataset.error = 'true';
        submitStatus.textContent = 'Complete the spam check before sending your request.';
        return;
    }

    const formData = new FormData(supportDraftForm);
    const request = {
        wallet: String(formData.get('wallet') || '').trim(),
        address: String(formData.get('address') || '').trim(),
        transaction: String(formData.get('transaction') || '').trim(),
        issue: String(formData.get('issue') || '').trim(),
        consent: formData.get('consent') === 'on',
        turnstileToken,
        website: String(formData.get('website') || '')
    };
    const draft = [
        'General Support Ticket',
        `Wallet: ${request.wallet}`,
        request.address ? `Public wallet address: ${request.address}` : null,
        request.transaction ? `Transaction hash or ID: ${request.transaction}` : null,
        `Issue: ${request.issue}`
    ].filter(Boolean).join('\n');

    submitTicketButton.disabled = true;
    submitTicketButton.textContent = 'Saving request…';
    submitStatus.textContent = 'Sending your request to the private support spreadsheet…';
    submitStatus.removeAttribute('data-error');
    ticketPreview.hidden = true;
    copyStatus.textContent = '';

    try {
        const response = await fetch('/api/tickets', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(request)
        });
        const result = await response.json();
        if (!response.ok) {
            throw new Error(result.error || 'The support request could not be saved.');
        }

        ticketDraft.value = `Ticket reference: ${result.id}\n\n${draft}`;
        ticketPreview.hidden = false;
        submitStatus.textContent = `Request saved. Your reference is ${result.id}.`;
        supportDraftForm.reset();
        selectWallet('');
    } catch (error) {
        submitStatus.dataset.error = 'true';
        submitStatus.textContent = error instanceof Error
            ? `Could not save request: ${error.message}`
            : 'Could not save request. Please try again.';
    } finally {
        turnstileToken = '';
        window.turnstile?.reset(turnstileWidgetId);
        submitTicketButton.disabled = true;
        submitTicketButton.textContent = 'Send support request';
    }
});

async function setupTicketProtection() {
    submitTicketButton.disabled = true;
    submitStatus.textContent = 'Loading secure spam protection…';

    try {
        const configResponse = await fetch('/api/config', { cache: 'no-store' });
        let config;
        try {
            config = await configResponse.json();
        } catch {
            throw new Error('Ticket submissions are available after Cloudflare deployment.');
        }
        if (!configResponse.ok || typeof config.turnstileSiteKey !== 'string') {
            throw new Error(config.error || 'Spam protection is not configured.');
        }

        await new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
            script.async = true;
            script.onload = resolve;
            script.onerror = () => reject(new Error('Spam protection could not be loaded.'));
            document.head.append(script);
        });

        turnstileWidgetId = window.turnstile.render(turnstileContainer, {
            sitekey: config.turnstileSiteKey,
            action: 'support_ticket',
            size: 'flexible',
            callback: (token) => {
                turnstileToken = token;
                submitStatus.textContent = '';
                submitStatus.removeAttribute('data-error');
                submitTicketButton.disabled = false;
            },
            'expired-callback': () => {
                turnstileToken = '';
                submitTicketButton.disabled = true;
                submitStatus.textContent = 'Spam check expired. Complete it again before submitting.';
            },
            'error-callback': () => {
                turnstileToken = '';
                submitTicketButton.disabled = true;
                submitStatus.dataset.error = 'true';
                submitStatus.textContent = 'Spam protection could not be verified. Please retry.';
            }
        });
    } catch (error) {
        submitTicketButton.disabled = true;
        submitStatus.dataset.error = 'true';
        submitStatus.textContent = error instanceof Error
            ? `${error.message} You can still contact us on Discord.`
            : 'Support request protection is unavailable. You can contact us on Discord.';
    }
}

copyTicketButton.addEventListener('click', async () => {
    try {
        await navigator.clipboard.writeText(ticketDraft.value);
        copyStatus.textContent = 'Draft copied. Paste it into your Discord support ticket.';
    } catch {
        ticketDraft.focus();
        ticketDraft.select();
        copyStatus.textContent = 'Automatic copy was blocked. The draft is selected so you can copy it manually.';
    }
});

renderWallets();
setupTicketProtection();
