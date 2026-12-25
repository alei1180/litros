import { onChoice, setChoice } from './dropdown.js';

const ITEMS_PER_PAGE = 10;
const alphabet = new Intl.Collator('ru', { sensitivity: 'base', numeric: true });
const results = document.getElementById('results');
const sort = document.getElementById('sort');
const forkFilter = document.getElementById('hideForks');
const list = document.getElementById('repositories');
let repositories = [];
let filtered = [];

export function clearRepositories() {
    results.hidden = true;
    repositories = [];
    filtered = [];
    list.replaceChildren();
}

export function displayRepositories(items) {
    repositories = items.map(repositoryWithNames);
    const forkCount = repositories.filter(repo => repo.fork).length;
    forkFilter.hidden = forkCount === 0;
    document.getElementById('forkCount').textContent = forkCount;
    results.hidden = false;
    updateResults();
}

function repositoryWithNames(repo) {
    const start = repo.full_name.indexOf('/') + 1;
    return {
        ...repo,
        owner: repo.owner || (start ? repo.full_name.slice(0, start - 1) : ''),
        name: repo.full_name.slice(start) || repo.name
    };
}

function repositoryItem(repo) {
    const item = document.getElementById('repository').content.firstElementChild.cloneNode(true);
    const link = item.querySelector('.repo-name');
    const avatar = item.querySelector('.repo-avatar img');
    if (repo.owner) {
        avatar.addEventListener('error', () => avatar.remove(), { once: true });
        avatar.src = 'https://github.com/' + encodeURIComponent(repo.owner) + '.png?size=72';
    } else {
        avatar.remove();
    }

    link.querySelector('span').textContent = repo.owner ? repo.owner + '/' : '';
    link.querySelector('strong').textContent = repo.name;
    link.href = repo.url?.startsWith('https://github.com/')
        ? repo.url
        : 'https://github.com/' + repo.full_name;
    item.querySelector('.fork').hidden = !repo.fork;
    item.querySelector('p').textContent = repo.description || 'Нет описания';
    const [stars, forks] = item.querySelectorAll('.repo-meta span');
    stars.append(repo.stargazers_count || 0);
    forks.append(repo.forks_count || 0);
    return item;
}

function showNextPage() {
    const start = list.childElementCount;
    const page = filtered.slice(start, start + ITEMS_PER_PAGE);
    list.append(...page.map(repositoryItem));
    document.getElementById('more').hidden = list.childElementCount >= filtered.length;
    document.getElementById('shown').textContent = filtered.length
        ? `Показано ${list.childElementCount} из ${filtered.length}`
        : 'Все найденные репозитории — форки. Отключите фильтр «Без форков», чтобы увидеть их.';
    if (start) list.children[start].querySelector('a').focus({ preventScroll: true });
}

function updateResults() {
    const hideForks = forkFilter.getAttribute('aria-pressed') === 'true';
    filtered = repositories.filter(repo => !hideForks || !repo.fork);
    if (sort.dataset.value === 'name') {
        filtered.sort((a, b) => alphabet.compare(a.name, b.name) || alphabet.compare(a.owner, b.owner));
    } else if (sort.dataset.value === 'owner') {
        filtered.sort((a, b) => alphabet.compare(a.owner, b.owner) || alphabet.compare(a.name, b.name));
    } else {
        filtered.sort((a, b) => (b.stargazers_count || 0) - (a.stargazers_count || 0));
    }
    document.getElementById('count').textContent = filtered.length;
    list.hidden = !filtered.length;
    list.replaceChildren();
    showNextPage();
}

setChoice(sort, 'stars');
onChoice(sort, value => {
    setChoice(sort, value);
    updateResults();
});
forkFilter.addEventListener('click', () => {
    const active = forkFilter.getAttribute('aria-pressed') === 'true';
    forkFilter.setAttribute('aria-pressed', !active);
    updateResults();
});
document.getElementById('more').addEventListener('click', showNextPage);
