document.addEventListener('DOMContentLoaded', function () {
    // ---------- 1. Мобильное меню (ванильный JS) ----------
    var burger = document.getElementById('burger');
    var nav = document.getElementById('main-nav');
    if (burger && nav) {
        burger.addEventListener('click', function () {
            nav.classList.toggle('open');
            burger.setAttribute('aria-expanded', nav.classList.contains('open'));
        });
        nav.querySelectorAll('a').forEach(function (link) {
            link.addEventListener('click', function () {
                nav.classList.remove('open');
                burger.setAttribute('aria-expanded', 'false');
            });
        });
    }

    // ---------- 2. Активный пункт навигации (ванильный JS) ----------
    var current = window.location.pathname.split('/').pop() || 'index.html';
    document.querySelectorAll('.main-nav a').forEach(function (link) {
        if (link.getAttribute('href') === current) link.classList.add('active');
    });

    // ---------- 3. Vue.js Приложение для заказа (contacts.html) ----------
    var appContainer = document.getElementById('order-app');
    if (!appContainer) return; // Если мы не на странице заказа, дальше не идем

    const { createApp, ref, computed } = Vue;

    const app = createApp({
        setup() {
            // Инициализация клиента Supabase
            const supabaseClient = supabase.createClient(
                'https://wwcvjrsypqydpgqetivp.supabase.co',
                'sb_publishable_KBoYg4gzWegXBg50U51uKg_3pm7vmKm'
            );

            // Каталог товаров
            const catalog = {
                burgers: [
                    { name: 'Классический бургер', price: 290, img: 'burger-classic.jpg' },
                    { name: 'Угольный бургер',     price: 340, img: 'burger-ugol.jpg' },
                    { name: 'Куриный бургер',      price: 270, img: 'burger-chicken.jpg' },
                    { name: 'Чизбургер',           price: 310, img: 'burger-cheese.jpg' }
                ],
                shaurma: [
                    { name: 'Шаурма с курицей',    price: 260, img: 'shaurma-chicken.jpg' },
                    { name: 'Шаурма с говядиной',  price: 310, img: 'shaurma-beef.jpg' },
                    { name: 'Ролл «Цезарь»',       price: 280, img: 'roll-caesar.jpg' },
                    { name: 'Ролл с лососем',      price: 350, img: 'roll-salmon.jpg' }
                ],
                snacks: [
                    { name: 'Картофель фри',            price: 150, img: 'fries.jpg' },
                    { name: 'Картофель по-деревенски',  price: 170, img: 'potato-wedges.jpg' },
                    { name: 'Луковые кольца',           price: 160, img: 'onion-rings.jpg' },
                    { name: 'Наггетсы, 6 шт',           price: 190, img: 'nuggets.jpg' },
                    { name: 'Сырные палочки',           price: 210, img: 'cheese-sticks.jpg' }
                ],
                drinks: [
                    { name: 'Лимонад «Цитрус»',  price: 180, img: 'lemonade-citrus.jpg' },
                    { name: 'Лимонад «Ягода»',   price: 190, img: 'lemonade-berry.jpg' },
                    { name: 'Молочный коктейль', price: 210, img: 'milkshake.jpg' },
                    { name: 'Американо',         price: 120, img: 'americano.jpg' },
                    { name: 'Капучино',          price: 160, img: 'cappuccino.jpg' },
                    { name: 'Латте',             price: 180, img: 'latte.jpg' }
                ],
                desserts: [
                    { name: 'Чизкейк',   price: 220, img: 'cheesecake.jpg' },
                    { name: 'Брауни',    price: 200, img: 'brownie.jpg' },
                    { name: 'Мороженое', price: 120, img: 'ice-cream.jpg' },
                    { name: 'Маффин',    price: 150, img: 'muffin.jpg' }
                ]
            };

            // Реактивные переменные
            const currentCat = ref('burgers');
            
            // Загружаем корзину из LocalStorage или создаем пустую
            let savedCart = {};
            try {
                savedCart = JSON.parse(localStorage.getItem('ogonjok_cart')) || {};
            } catch (e) {
                savedCart = {};
            }
            const cart = ref(savedCart);

            const isSubmitting = ref(false);
            const submitStatus = ref({ show: false, type: '', text: '' });
            const formData = ref({ name: '', phone: '', address: '', comment: '' });

            // Вычисляемые свойства (Vue сам пересчитывает их при изменении данных)
            const currentItems = computed(() => catalog[currentCat.value] || []);

            const cartItems = computed(() => {
                return Object.keys(cart.value).map(name => {
                    const item = cart.value[name];
                    return { name, qty: item.qty, price: item.price, sum: item.qty * item.price };
                });
            });

            const totalPrice = computed(() => {
                return cartItems.value.reduce((sum, item) => sum + item.sum, 0);
            });

            const totalCount = computed(() => {
                return cartItems.value.reduce((sum, item) => sum + item.qty, 0);
            });

            // Методы
            const setCategory = (cat) => {
                currentCat.value = cat;
            };

            const changeQty = (itemName, delta) => {
                let item = null;
                for (const cat in catalog) {
                    const found = catalog[cat].find(i => i.name === itemName);
                    if (found) { item = found; break; }
                }
                if (!item) return;

                const newCart = { ...cart.value };
                if (!newCart[itemName]) {
                    newCart[itemName] = { qty: 0, price: item.price };
                }
                
                newCart[itemName].qty += delta;

                if (newCart[itemName].qty <= 0) {
                    delete newCart[itemName];
                }
                
                cart.value = newCart;
                saveCart();
            };

            const saveCart = () => {
                try {
                    localStorage.setItem('ogonjok_cart', JSON.stringify(cart.value));
                } catch (e) {}
            };

            const clearCart = () => {
                cart.value = {};
                saveCart();
            };

            const submitOrder = async () => {
                if (Object.keys(cart.value).length === 0) {
                    submitStatus.value = { show: true, type: 'error', text: 'Добавьте хотя бы одну позицию в корзину.' };
                    return;
                }

                isSubmitting.value = true;
                submitStatus.value = { show: true, type: '', text: 'Отправляем...' };

                try {
                    // 1. Сохраняем заказ в Supabase
                    const { error } = await supabaseClient.from('orders').insert({
                        customer_name: formData.value.name,
                        phone: formData.value.phone,
                        address: formData.value.address || null,
                        comment: formData.value.comment || null,
                        items: cart.value, // Сохраняем объект корзины
                        total_price: totalPrice.value
                    });

                    if (error) throw error;

                    // 2. Успех
                    submitStatus.value = { show: true, type: 'success', text: 'Заказ принят. Мы свяжемся с вами!' };
                    formData.value = { name: '', phone: '', address: '', comment: '' };
                    clearCart();

                } catch (err) {
                    console.error('Ошибка БД Supabase:', err);
                    submitStatus.value = { show: true, type: 'error', text: 'Не удалось сохранить заказ. Попробуйте позже.' };
                } finally {
                    isSubmitting.value = false;
                }
            };

            // Возвращаем всё, что должно быть доступно в HTML
            return {
                currentCat,
                currentItems,
                cart,
                cartItems,
                totalPrice,
                totalCount,
                setCategory,
                changeQty,
                clearCart,
                formData,
                isSubmitting,
                submitStatus,
                submitOrder
            };
        }
    });

    // Монтируем приложение
    app.mount('#order-app');
});
