import { closeMenu, onChoice, setChoice } from './dropdown.js';

const defaultStyle = 'flat';
const badge = document.getElementById('badge-section');
const badgeStyle = document.getElementById('badgeStyle');
const formats = document.getElementById('formats');
const format = document.getElementById('format');
const copyStatus = document.getElementById('copyStatus');
const codePanel = document.getElementById('codePanel');
const code = document.getElementById('code');
const link = document.getElementById('badgeLink');
const image = link.querySelector('img');
const toggleCode = document.getElementById('showCode');
let badgeCode;
let copyTimer;

export function clearBadge() {
    badge.hidden = true;
    badgeCode = null;
    clearCopyStatus();
}

export function selectBadgeStyle(style) {
    const supported = Array.from(badgeStyle.querySelectorAll('button')).some(button => button.value === style);
    setChoice(badgeStyle, supported ? style : defaultStyle);
}

export function displayBadge(name, previewState) {
    const url = location.origin + '/package/' + name;
    if (link.href.toLowerCase() !== url.toLowerCase()) {
        setChoice(format, 'Markdown');
        hideCode();
    }
    link.href = url;
    link.dataset.preview = previewState;
    image.alt = 'Использование пакета ' + name;
    badge.hidden = false;
    updateBadgeStyle();
}

function applyStyle(url) {
    const style = badgeStyle.dataset.value;
    if (style === defaultStyle) {
        url.searchParams.delete('style');
    } else {
        url.searchParams.set('style', style);
    }
    return url;
}

function updateBadgeStyle() {
    const url = link.href;
    const svg = applyStyle(new URL(url + '.svg'));
    badgeCode = {
        Markdown: `[![Used by](${svg})](${url})`,
        HTML: `<a href="${url}">\n  <img src="${svg}" alt="Used by">\n</a>`,
        SVG: svg.href
    };

    // Состояние меняет ключ кэша предпросмотра, а ссылка для README остаётся постоянной.
    svg.searchParams.set('preview', link.dataset.preview);
    image.src = svg.href;
    if (!codePanel.hidden) showCode(format.dataset.value);
    clearCopyStatus();
}

function clearCopyStatus() {
    clearTimeout(copyTimer);
    copyStatus.textContent = '';
    copyStatus.className = '';
}

function fitCodeHeight() {
    if (codePanel.hidden || CSS.supports('field-sizing', 'content')) return;
    code.style.height = 'auto';
    code.style.height = (code.scrollHeight + code.offsetHeight - code.clientHeight) + 'px';
}

window.addEventListener('resize', fitCodeHeight);

function showCode(type) {
    setChoice(format, type);
    code.value = badgeCode[type];
    toggleCode.textContent = 'Скрыть код';
    codePanel.hidden = false;
    fitCodeHeight();
}

function hideCode() {
    codePanel.hidden = true;
    toggleCode.textContent = 'Показать код';
}

async function copyBadge(type) {
    const current = badgeCode;
    if (formats.open) closeMenu(formats);
    if (!codePanel.hidden) showCode(type);
    clearCopyStatus();
    try {
        await navigator.clipboard.writeText(current[type]);
        if (current !== badgeCode) return;
        copyStatus.className = 'success';
        copyStatus.textContent = 'Скопировано (' + type + ')';
        copyTimer = setTimeout(clearCopyStatus, 2000);
    } catch {
        if (current !== badgeCode) return;
        showCode(type);
        code.select();
        copyStatus.className = 'error';
        copyStatus.textContent = 'Нет доступа к буферу обмена. Скопируйте выделенный текст вручную.';
    }
}

document.getElementById('copyMarkdown').addEventListener('click', () => copyBadge('Markdown'));
document.getElementById('copyHtml').addEventListener('click', () => copyBadge('HTML'));
document.getElementById('copySvg').addEventListener('click', () => copyBadge('SVG'));
document.getElementById('copyCode').addEventListener('click', () => copyBadge(format.dataset.value));
toggleCode.addEventListener('click', () => {
    closeMenu(formats);
    clearCopyStatus();
    if (codePanel.hidden) {
        showCode(format.dataset.value);
        format.querySelector('summary').focus();
    } else {
        hideCode();
    }
});

onChoice(badgeStyle, style => {
    setChoice(badgeStyle, style);
    history.replaceState(null, '', applyStyle(new URL(location.href)));
    updateBadgeStyle();
});

onChoice(format, type => {
    clearCopyStatus();
    showCode(type);
});
