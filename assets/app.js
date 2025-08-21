/* global Vue */
(function () {
  const { createApp, ref, computed, watch, onMounted } = Vue;

  function formatCurrency(amount) {
    return new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD' }).format(amount);
  }

  function generateCatalog() {
    const catalog = [
      { id: 1, name: 'Aurora Headphones', price: 129.99, category: 'Audio', rating: 4.6, stock: 8, badge: 'Bestseller' },
      { id: 2, name: 'Nimbus Bluetooth Speaker', price: 89.0, category: 'Audio', rating: 4.3, stock: 14 },
      { id: 3, name: 'Lumen Smart Bulb', price: 19.99, category: 'Home', rating: 4.4, stock: 30 },
      { id: 4, name: 'Pulse Fitness Watch', price: 169.0, category: 'Wearables', rating: 4.5, stock: 11, badge: 'New' },
      { id: 5, name: 'Breeze Air Purifier', price: 219.0, category: 'Home', rating: 4.7, stock: 6 },
      { id: 6, name: 'PixelPro Action Cam', price: 249.99, category: 'Cameras', rating: 4.2, stock: 9 },
      { id: 7, name: 'Focus Mechanical Keyboard', price: 119.0, category: 'Computers', rating: 4.8, stock: 5, badge: 'Limited' },
      { id: 8, name: 'Glide Wireless Mouse', price: 39.5, category: 'Computers', rating: 4.1, stock: 40 },
      { id: 9, name: 'Clarity 27" 4K Monitor', price: 349.0, category: 'Computers', rating: 4.6, stock: 7 },
      { id: 10, name: 'Voyager Drone Mini', price: 299.0, category: 'Drones', rating: 4.0, stock: 12 },
      { id: 11, name: 'Echo Noise Cancelling Mic', price: 79.99, category: 'Audio', rating: 4.3, stock: 22 },
      { id: 12, name: 'Orbit Smart Thermostat', price: 199.0, category: 'Home', rating: 4.5, stock: 10 },
    ];

    for (const product of catalog) {
      const seed = String(product.id).padStart(3, '0');
      product.image = `https://picsum.photos/seed/${seed}/600/600`;
      product.description = `${product.name} — premium quality, thoughtfully designed. Category: ${product.category}.`;
    }
    return catalog;
  }

  createApp({
    setup() {
      const products = ref(generateCatalog());
      const searchQuery = ref('');
      const selectedCategory = ref('');
      const sortBy = ref('featured');

      const catalogMinPrice = Math.min(...products.value.map(p => p.price));
      const catalogMaxPrice = Math.max(...products.value.map(p => p.price));
      const priceMin = ref(catalogMinPrice);
      const priceMax = ref(catalogMaxPrice);

      const isCartOpen = ref(false);
      const cart = ref([]); // items: { productId, quantity }

      const isProductOpen = ref(false);
      const activeProduct = ref(null);

      const categories = computed(() => {
        return Array.from(new Set(products.value.map(p => p.category)));
      });

      const filteredProducts = computed(() => {
        const query = searchQuery.value.toLowerCase();
        return products.value.filter(p => {
          const matchesQuery = query ? p.name.toLowerCase().includes(query) : true;
          const matchesCategory = selectedCategory.value ? p.category === selectedCategory.value : true;
          const matchesPrice = p.price >= priceMin.value && p.price <= priceMax.value;
          return matchesQuery && matchesCategory && matchesPrice;
        });
      });

      const sortedProducts = computed(() => {
        const arr = [...filteredProducts.value];
        switch (sortBy.value) {
          case 'price-asc':
            return arr.sort((a, b) => a.price - b.price);
          case 'price-desc':
            return arr.sort((a, b) => b.price - a.price);
          case 'name-asc':
            return arr.sort((a, b) => a.name.localeCompare(b.name));
          case 'name-desc':
            return arr.sort((a, b) => b.name.localeCompare(a.name));
          case 'rating-desc':
            return arr.sort((a, b) => b.rating - a.rating);
          default:
            return arr;
        }
      });

      function resetFilters() {
        searchQuery.value = '';
        selectedCategory.value = '';
        sortBy.value = 'featured';
        priceMin.value = catalogMinPrice;
        priceMax.value = catalogMaxPrice;
      }

      function findProduct(productId) {
        return products.value.find(p => p.id === productId) || null;
      }

      const cartItems = computed(() => {
        return cart.value.map(item => {
          const product = findProduct(item.productId);
          const lineTotal = product ? product.price * item.quantity : 0;
          return { product, quantity: item.quantity, lineTotal };
        }).filter(row => row.product);
      });

      const cartTotalQuantity = computed(() => cartItems.value.reduce((sum, it) => sum + it.quantity, 0));
      const cartSubtotal = computed(() => cartItems.value.reduce((sum, it) => sum + it.lineTotal, 0));

      function addToCart(product) {
        const existing = cart.value.find(i => i.productId === product.id);
        if (existing) {
          existing.quantity = Math.min(existing.quantity + 1, 99);
        } else {
          cart.value.push({ productId: product.id, quantity: 1 });
        }
        isCartOpen.value = true;
      }

      function removeFromCart(productId) {
        cart.value = cart.value.filter(i => i.productId !== productId);
      }

      function changeQty(productId, qty) {
        qty = Math.max(1, Math.min(99, Number(qty) || 1));
        const item = cart.value.find(i => i.productId === productId);
        if (item) item.quantity = qty;
      }

      function incrementQty(productId) { changeQty(productId, (cart.value.find(i => i.productId === productId)?.quantity || 0) + 1); }
      function decrementQty(productId) { changeQty(productId, (cart.value.find(i => i.productId === productId)?.quantity || 0) - 1); }

      function clearCart() { cart.value = []; }
      function toggleCart() { isCartOpen.value = !isCartOpen.value; }

      function openProduct(product) { activeProduct.value = product; isProductOpen.value = true; }
      function closeProduct() { activeProduct.value = null; isProductOpen.value = false; }

      function checkout() {
        alert(`Thank you! This is a demo. You have ${cartTotalQuantity.value} item(s) totaling ${formatCurrency(cartSubtotal.value)}.`);
      }

      // Persist cart to localStorage
      const CART_KEY = 'vueshop.cart.v1';
      onMounted(() => {
        try {
          const saved = JSON.parse(localStorage.getItem(CART_KEY) || '[]');
          if (Array.isArray(saved)) cart.value = saved;
        } catch (e) {}
      });
      watch(cart, (val) => {
        try { localStorage.setItem(CART_KEY, JSON.stringify(val)); } catch (e) {}
      }, { deep: true });

      const currentYear = new Date().getFullYear();

      return {
        // state
        products,
        searchQuery,
        selectedCategory,
        sortBy,
        priceMin,
        priceMax,
        catalogMinPrice,
        catalogMaxPrice,
        isCartOpen,
        cart,
        isProductOpen,
        activeProduct,
        currentYear,

        // derived
        categories,
        filteredProducts,
        sortedProducts,
        cartItems,
        cartTotalQuantity,
        cartSubtotal,

        // methods
        formatCurrency,
        resetFilters,
        addToCart,
        removeFromCart,
        changeQty,
        incrementQty,
        decrementQty,
        clearCart,
        toggleCart,
        openProduct,
        closeProduct,
        checkout,
      };
    },
  }).mount('#app');
})();

