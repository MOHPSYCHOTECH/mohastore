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

// --- Cart State (Unified to one single localStorage key) ---
let cart = JSON.parse(localStorage.getItem('MOHA_CART')) || [];

// 1. Function to update all cart badge indicators on the current page
function updateCartBadge() {
    // Sum up total quantities of all items
    const totalCount = cart.reduce((total, item) => total + item.quantity, 0);
    
    // Select all elements with the class 'cart-count' (covers both mobile and desktop)
    const badges = document.querySelectorAll('.cart-count');
    badges.forEach(badge => {
        badge.textContent = totalCount;
    });
}

// 2. Save Cart Helper
function saveCart() {
    localStorage.setItem('MOHA_CART', JSON.stringify(cart));
    updateCartBadge();
}

// 3. Shop Page Logic: Wire up "Add to Cart" buttons
function initShopPage() {
    const addToCartBtns = document.querySelectorAll('.add-to-cart-btn');
    
    addToCartBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault(); // Stop page from jumping back up on click

            const id = btn.getAttribute('data-id');
            const name = btn.getAttribute('data-name');
            const price = parseFloat(btn.getAttribute('data-price'));
            const image = btn.getAttribute('data-image');

            // Check if item already exists in cart
            const existingItem = cart.find(item => item.id === id);

            if (existingItem) {
                existingItem.quantity += 1;
            } else {
                cart.push({
                    id: id,
                    name: name,
                    price: price,
                    image: image,
                    quantity: 1
                });
            }

            saveCart();
            alert(`${name} has been added to your cart!`);
        });
    });
}

function initCartPage() {
    const container = document.getElementById('cart-items-container');
    if (!container) return; // Exit if we aren't on the cart page

    const proceedBtn = document.getElementById('proceed-btn');
    const checkoutModal = document.getElementById('checkout-modal');
    const closeCheckout = document.getElementById('close-checkout');
    const checkoutForm = document.getElementById('checkout-form');
    const modalTotalAmount = document.getElementById('modal-total-amount');

    let currentTotalPayable = 0; // Track the current total for the payment form

    renderCartItems();

    // Toggle checkout modal open
    if (proceedBtn) {
        proceedBtn.addEventListener('click', () => {
            if (cart.length === 0) {
                alert("Your cart is empty!");
                return;
            }
            // Update total in the modal
            modalTotalAmount.textContent = `Ksh ${currentTotalPayable.toLocaleString()}`;
            checkoutModal.style.display = 'flex';
        });
    }

    // Toggle checkout modal closed
    if (closeCheckout) {
        closeCheckout.addEventListener('click', () => {
            checkoutModal.style.display = 'none';
        });
    }

    // Handle Form Submission and Trigger Payment
    if (checkoutForm) {
        checkoutForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            const name = document.getElementById('cust-name').value;
            const location = document.getElementById('cust-location').value;
            let rawPhone = document.getElementById('cust-phone').value.trim();

            // Normalize Kenyan phone format (Needs to be 254XXXXXXXXX for Daraja API)
            let formattedPhone = rawPhone;
            if (rawPhone.startsWith('0')) {
                formattedPhone = `254${rawPhone.slice(1)}`;
            } else if (rawPhone.startsWith('+254')) {
                formattedPhone = rawPhone.slice(1);
            } else if (rawPhone.startsWith('7') || rawPhone.startsWith('1')) {
                formattedPhone = `254${rawPhone}`;
            }

            if (formattedPhone.length !== 12) {
                alert("Please enter a valid M-Pesa phone number (e.g. 0712345678).");
                return;
            }

            // Show status screen loader
            const payBtn = document.getElementById('pay-now-btn');
            const statusDiv = document.getElementById('payment-status');
            const statusText = document.getElementById('status-text');

            payBtn.disabled = true;
            payBtn.textContent = "Processing...";
            statusDiv.style.display = 'block';
            statusText.textContent = "Sending STK PIN Prompt request to your phone...";

            // ⚠️ Fetch the secure STK Push from your Backend Server endpoint
            try {
                const response = await fetch('https://yourbackendserver.com/api/mpesa-stk', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        phone: formattedPhone,
                        amount: currentTotalPayable,
                        name: name,
                        location: location,
                        cart: cart
                    })
                });

                const data = await response.json();

                if (response.ok && data.ResponseCode === "0") {
                    statusText.textContent = "Request Sent! Please check your phone, enter your M-Pesa PIN, and wait.";
                    
                    // (Optional) Implement status polling check here
                    setTimeout(() => {
                        alert("Thank you! Once payment is complete, you will receive a confirmation message.");
                        // Clear the cart and reload
                        localStorage.removeItem('MOHA_CART');
                        window.location.reload();
                    }, 10000); // 10 seconds check-in window simulation

                } else {
                    throw new Error(data.message || "Could not complete request.");
                }

            } catch (error) {
                console.error(error);
                statusText.textContent = `Error: ${error.message}. Please try again.`;
                payBtn.disabled = false;
                payBtn.textContent = "Pay via M-Pesa (STK Push)";
            }
        });
    }

    function renderCartItems() {
        container.innerHTML = ""; // Clear table row layout
        
        if (cart.length === 0) {
            container.innerHTML = `<tr><td colspan="6" style="text-align:center; padding: 20px;">Your cart is empty.</td></tr>`;
            calculateTotals();
            return;
        }

        cart.forEach((item) => {
            const tr = document.createElement('tr');
            
            tr.innerHTML = `
                <td><a href="#" class="remove-item" data-id="${item.id}"><i class="far fa-times-circle" style="color: #ef3636; font-size: 20px; cursor: pointer;"></i></a></td>
                <td><img src="${item.image}" alt="${item.name}" style="width: 70px;"></td>
                <td>${item.name}</td>
                <td>Ksh ${item.price.toLocaleString()}</td>
                <td><input type="number" class="item-qty" data-id="${item.id}" value="${item.quantity}" min="1"></td>
                <td class="subtotal-cell">Ksh ${(item.price * item.quantity).toLocaleString()}</td>
            `;
            
            container.appendChild(tr);
        });

        // Add listeners to Quantity inputs
        document.querySelectorAll('.item-qty').forEach(input => {
            input.addEventListener('change', (e) => {
                const targetId = e.target.getAttribute('data-id');
                const newQty = parseInt(e.target.value);
                
                if (newQty > 0) {
                    const item = cart.find(item => item.id === targetId);
                    if (item) {
                        item.quantity = newQty;
                        saveCart();
                        renderCartItems(); // Re-render table elements & totals
                    }
                }
            });
        });

        // Add listeners to Remove buttons
        document.querySelectorAll('.remove-item').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                const targetId = btn.getAttribute('data-id');
                cart = cart.filter(item => item.id !== targetId);
                saveCart();
                renderCartItems();
            });
        });

        calculateTotals();
    }

    function calculateTotals() {
        const subtotalElement = document.getElementById('cart-subtotal');
        const shippingElement = document.getElementById('cart-shipping'); 
        const totalElement = document.getElementById('cart-total-final');
        
        const subtotal = cart.reduce((total, item) => total + (item.price * item.quantity), 0);
        const shippingFee = subtotal * 0.025;
        currentTotalPayable = subtotal + shippingFee; // update tracking variable
        
        if (subtotalElement) subtotalElement.textContent = `Ksh ${subtotal.toLocaleString()}`;
        if (shippingElement) shippingElement.textContent = `Ksh ${shippingFee.toLocaleString()}`;
        if (totalElement) totalElement.textContent = `Ksh ${currentTotalPayable.toLocaleString()}`;
    }
}

// --- DOM Initialization ---
document.addEventListener('DOMContentLoaded', () => {
    // Instantly sync badging structure on document ready
    updateCartBadge();

    // Check if we are on shop.html (by looking for Add to Cart elements)
    if (document.querySelector('.add-to-cart-btn')) {
        initShopPage();
    }

    // Check if we are on cart.html (by looking for the cart table element)
    if (document.getElementById('cart-items-container')) {
        initCartPage();
    }
});