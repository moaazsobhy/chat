const API_URL = '/api/chat';
const STORAGE_KEY = 'customs_chat_messages_v1';

const heroSectionEl = document.getElementById('heroSection');
const heroCopyEl = document.getElementById('heroCopy');
const messagesEl = document.getElementById('messages');
const formEl = document.getElementById('chatForm');
const inputEl = document.getElementById('messageInput');
const sendBtnEl = document.getElementById('sendBtn');
const statusEl = document.getElementById('statusText');
const newChatBtnEl = document.getElementById('newChatBtn');
const countPillEl = document.getElementById('countPill');

let chatMessages = loadMessages();

function loadMessages() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
}

function saveMessages() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(chatMessages));
    countPillEl.textContent = `عدد المتابعات: ${chatMessages.length}`;
}

function setStatus(text, isError = false) {
    statusEl.textContent = text;
    statusEl.classList.toggle('error', isError);
}

function enableHistoryMode() {
    heroSectionEl.classList.add('history-mode');
    heroCopyEl.classList.add('hidden');
    messagesEl.classList.add('has-history');
}

function resetHistoryMode() {
    heroSectionEl.classList.remove('history-mode');
    heroCopyEl.classList.remove('hidden');
    messagesEl.classList.remove('has-history');
}

function renderMessage(role, text) {
    const currentEmptyState = document.getElementById('emptyState');
    if (currentEmptyState) currentEmptyState.remove();

    enableHistoryMode();

    const item = document.createElement('article');
    item.className = `message ${role}`;
    item.innerHTML = `
        <div class="avatar">${role === 'user' ? 'عميل' : 'CLS'}</div>
        <div class="bubble"></div>
    `;
    item.querySelector('.bubble').textContent = text;
    messagesEl.appendChild(item);
    messagesEl.scrollTop = messagesEl.scrollHeight;
    return item;
}

function renderPendingMessage() {
    return renderMessage('assistant', 'جارٍ مراجعة الطلب...');
}

function renderAllMessages() {
    messagesEl.innerHTML = '';

    if (chatMessages.length === 0) {
        messagesEl.innerHTML = '<div class="empty-state" id="emptyState"></div>';
        resetHistoryMode();
    } else {
        enableHistoryMode();
        chatMessages.forEach((message) => renderMessage(message.role, message.content));
    }

    saveMessages();
}

function setBusy(isBusy) {
    sendBtnEl.disabled = isBusy;
    newChatBtnEl.disabled = isBusy;
    inputEl.disabled = isBusy;
}

async function resetChat() {
    chatMessages = [];
    renderAllMessages();
    setStatus('جاهز');
    inputEl.focus();
}

async function sendMessage(message) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 45000);

    try {
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                message,
                history: chatMessages.slice(-12),
            }),
            signal: controller.signal,
        });

        const data = await response.json();
        if (!response.ok) {
            throw new Error(data.error || 'حدث خطأ أثناء جلب الرد.');
        }

        return data;
    } finally {
        clearTimeout(timeoutId);
    }
}

formEl.addEventListener('submit', async (event) => {
    event.preventDefault();

    const message = inputEl.value.trim();
    if (!message) {
        setStatus('اكتب رسالة أولًا.', true);
        return;
    }

    chatMessages.push({ role: 'user', content: message });
    renderAllMessages();
    const pendingMessageEl = renderPendingMessage();

    inputEl.value = '';
    inputEl.style.height = '';
    setBusy(true);
    setStatus('جارٍ تجهيز الرد...');

    try {
        const data = await sendMessage(message);
        pendingMessageEl.remove();

        chatMessages.push({ role: 'assistant', content: data.reply });
        renderAllMessages();
        setStatus('جاهز');
    } catch (error) {
        pendingMessageEl.remove();
        const messageText = error.name === 'AbortError'
            ? 'تأخر الرد أكثر من المتوقع. جرّب مرة أخرى أو قلّل طول الطلب.'
            : (error.message || 'حصل خطأ غير متوقع.');

        chatMessages.push({ role: 'assistant', content: messageText });
        renderAllMessages();
        setStatus(messageText, true);
    } finally {
        setBusy(false);
        inputEl.focus();
    }
});

newChatBtnEl.addEventListener('click', resetChat);

inputEl.addEventListener('input', () => {
    inputEl.style.height = 'auto';
    inputEl.style.height = `${Math.min(inputEl.scrollHeight, 220)}px`;
});

document.querySelectorAll('[data-prompt]').forEach((button) => {
    button.addEventListener('click', () => {
        inputEl.value = button.dataset.prompt || '';
        inputEl.dispatchEvent(new Event('input'));
        inputEl.focus();
    });
});

renderAllMessages();
