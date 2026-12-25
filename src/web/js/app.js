import { clearBadge, displayBadge, selectBadgeStyle } from './badge.js';
import { clearRepositories, displayRepositories } from './repositories.js';
import { closeAllMenus } from './dropdown.js';

const input = document.getElementById('packageInput');
const notice = document.getElementById('notice');
const retryButton = document.getElementById('retry');
let request;

function showNotice(message, { state = 'loading', title = '', retry = false } = {}) {
    notice.className = 'notice ' + state;
    document.getElementById('noticeTitle').textContent = title;
    document.getElementById('noticeText').textContent = message;
    retryButton.hidden = !retry;
    retryButton.setAttribute('aria-disabled', state === 'loading');
    notice.hidden = false;
}

function validate(name) {
    if (!name) return 'Введите название пакета.';
    if (name.length > 40) return 'Название пакета не должно превышать 40 символов.';
    if (!/^[a-zA-Z0-9_-]+$/.test(name)) {
        return 'Используйте латинские буквы, цифры, дефис или подчёркивание.';
    }
}

function resetSearch(name) {
    request?.abort();
    closeAllMenus();
    clearBadge();
    clearRepositories();
    document.body.classList.toggle('home', name === null);
    input.removeAttribute('aria-invalid');
    input.removeAttribute('aria-describedby');
    input.value = name ?? '';
}

function updatePackageUrl(name) {
    const url = new URL(location.href);
    if (name) {
        url.searchParams.set('package', name);
    } else {
        url.searchParams.delete('package');
    }
    if (url.href !== location.href) history.pushState(null, '', url);
}

async function loadPackage(name, signal) {
    const response = await fetch('/package/' + name + '.json', { signal, cache: 'no-store' });
    if (!response.ok) throw new Error(response.status);
    const data = await response.json();
    if (!Array.isArray(data.repositories) && !data.error && !data.message) {
        throw new Error('Некорректный ответ сервера');
    }
    return data;
}

function displayPackage(name, data) {
    if (data.error) return showNotice(data.error, { state: 'error' });
    displayBadge(name, data.message ? 'pending' : data.repositories.length);
    if (data.message) {
        showNotice('Данные по пакету ' + name + ' появятся после обработки запроса.', {
            state: 'pending', title: 'Сбор данных в очереди', retry: true
        });
        return;
    }

    if (data.repositories.length) {
        notice.hidden = true;
        displayRepositories(data.repositories);
    } else {
        showNotice('Проверьте название пакета или попробуйте другой запрос.', {
            state: 'empty', title: 'Репозитории с пакетом ' + name + ' не найдены'
        });
    }
}

async function search(name, { updateHistory = false, retry = false } = {}) {
    resetSearch(name);
    const error = name === null ? null : validate(name);
    if (updateHistory) updatePackageUrl(error ? null : name);

    document.title = name && !error ? name + ' - Litros' : 'Litros — где используют пакеты OneScript';
    if (name === null) {
        notice.hidden = true;
        return;
    }
    if (error) {
        showNotice(error, { state: 'error' });
        input.setAttribute('aria-invalid', 'true');
        input.setAttribute('aria-describedby', 'message');
        input.focus();
        return;
    }

    showNotice('Ищем репозитории с пакетом ' + name + '…', { retry });
    request = new AbortController();
    const { signal } = request;
    let data;
    try {
        data = await loadPackage(name, signal);
    } catch {
        if (!signal.aborted) {
            showNotice('Не удалось загрузить данные пакета ' + name + '. Попробуйте ещё раз.', {
                state: 'error', retry: true
            });
        }
        return;
    }
    if (signal.aborted) return;

    const retryFocused = document.activeElement === retryButton;
    displayPackage(name, data);
    if (retryFocused && (notice.hidden || retryButton.hidden)) {
        document.getElementById(notice.hidden ? 'resultsTitle' : 'message').focus();
    }
}

function searchFromUrl() {
    const params = new URLSearchParams(location.search);
    selectBadgeStyle(params.get('style'));
    search(params.get('package'));
}

document.querySelector('form').addEventListener('submit', event => {
    event.preventDefault();
    search(input.value.trim(), { updateHistory: true });
});
retryButton.addEventListener('click', () => {
    if (retryButton.getAttribute('aria-disabled') === 'true') return;
    search(new URLSearchParams(location.search).get('package'), { retry: true });
});
window.addEventListener('popstate', searchFromUrl);

searchFromUrl();
if (document.body.classList.contains('home') && matchMedia('(pointer: fine)').matches) input.focus();
