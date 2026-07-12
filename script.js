// Select the mobile hamburger icon, the close icon, and the navigation menu
const bar = document.getElementById('bar');
const close = document.getElementById('close');
const nav = document.getElementById('navbar');

// Handle opening the menu when clicking the hamburger icon
if (bar && nav) {
    bar.addEventListener('click', () => {
        nav.classList.add('active');
    });
}

// Handle closing the menu when clicking the close icon
if (close && nav) {
    close.addEventListener('click', () => {
        nav.classList.remove('active');
    });
}