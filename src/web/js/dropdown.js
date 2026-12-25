const dropdowns = document.querySelectorAll('details[name="dropdown"]');

export function closeAllMenus() {
    dropdowns.forEach(menu => menu.open = false);
}

export function closeMenu(menu) {
    menu.open = false;
    menu.querySelector('summary').focus();
}

export function setChoice(menu, value) {
    menu.dataset.value = value;
    for (const button of menu.querySelectorAll('button')) {
        const selected = button.value === value;
        button.setAttribute('aria-pressed', selected);
        if (selected) menu.querySelector('summary span').textContent = button.textContent;
    }
}

export function onChoice(menu, select) {
    menu.querySelectorAll('button').forEach(button => {
        button.addEventListener('click', () => {
            select(button.value);
            closeMenu(menu);
        });
    });
}

dropdowns.forEach(menu => {
    menu.addEventListener('keydown', event => {
        if (event.key === 'Escape' && menu.open) {
            closeMenu(menu);
            return;
        }
        if (!['ArrowDown', 'ArrowUp'].includes(event.key)) return;
        event.preventDefault();
        menu.open = true;
        const buttons = Array.from(menu.querySelectorAll('button'));
        const index = buttons.indexOf(event.target);
        if (event.key === 'ArrowDown') {
            (buttons[index + 1] || buttons[0]).focus();
        } else {
            (buttons[index - 1] || buttons[buttons.length - 1]).focus();
        }
    });
    menu.addEventListener('focusout', event => {
        if (event.relatedTarget && !menu.contains(event.relatedTarget)) menu.open = false;
    });
});
document.addEventListener('click', event => {
    dropdowns.forEach(menu => {
        if (!menu.contains(event.target)) menu.open = false;
    });
});
