$(document).ready(function() {
    let menuDataGlobal = null;
    let tasasCambio = {};
    let monedasDisponibles = {};
    let monedaBase = 'USD';

    // Cargar las monedas disponibles desde la API
    function cargarMonedas() {
        $.ajax({
            url: 'https://api.exchangerate-api.com/v4/currencies',
            method: 'GET',
            success: function(data) {
                monedasDisponibles = data;
                cargarTasasCambio();
            },
            error: function() {
                console.error('Error al cargar las monedas');
                // Cargar monedas por defecto si falla
                monedasDisponibles = {
                    'USD': 'United States Dollar',
                    'EUR': 'Euro',
                    'CRC': 'Costa Rican Colón',
                    'MXN': 'Mexican Peso',
                    'GBP': 'British Pound Sterling'
                };
                cargarTasasCambio();
            }
        });
    }

    // Cargar las tasas de cambio desde la API
    function cargarTasasCambio() {
        $.ajax({
            url: 'https://api.exchangerate-api.com/v4/latest/' + monedaBase,
            method: 'GET',
            success: function(data) {
                tasasCambio = data.rates;
                poblarSelectorMoneda();
            },
            error: function() {
                console.error('Error al cargar las tasas de cambio');
                // Tasas por defecto si falla
                tasasCambio = {
                    'USD': 1,
                    'EUR': 0.92,
                    'CRC': 510,
                    'MXN': 17.5,
                    'GBP': 0.79
                };
                poblarSelectorMoneda();
            }
        });
    }

    // Poblar el selector de monedas
    function poblarSelectorMoneda() {
        let opciones = '';
        const monedasPrincipales = ['USD', 'EUR', 'CRC', 'MXN', 'GBP', 'ARS', 'COP', 'JPY', 'CNY'];
        
        monedasPrincipales.forEach(function(codigo) {
            if (monedasDisponibles[codigo] && tasasCambio[codigo]) {
                const selected = codigo === 'USD' ? 'selected' : '';
                const nombre = monedasDisponibles[codigo];
                opciones += `<option value="${codigo}" ${selected}>${nombre} (${codigo})</option>`;
            }
        });
        
        $('#tipoCambio').html(opciones);
    }

    // Inicializar: cargar monedas y menú
    cargarMonedas();

    // Cargar el menú desde el archivo JSON
    $.getJSON('apimenu/menu_mediterraneo.json', function(data) {
        menuDataGlobal = data;
        renderMenu(data, 'USD');
        // Activar la primera pestaña
        $('#menu-starters-tab').addClass('active');
    }).fail(function(jqXHR, textStatus, errorThrown) {
        console.error('Error al cargar el menú:', textStatus, errorThrown);
        $('#menuTabContent').html('<div class="alert alert-danger">Error al cargar el menú. Por favor, intente nuevamente.</div>');
    });

    // Evento de cambio de moneda
    $(document).on('change', '#tipoCambio', function() {
        const monedaSeleccionada = $(this).val();
        console.log('Cambiando a moneda:', monedaSeleccionada);
        if (menuDataGlobal) {
            renderMenu(menuDataGlobal, monedaSeleccionada);
            // Activar visualmente la pestaña de Entradas
            $('#menu-starters-tab').trigger('click');
        }
    });

    // Función para obtener el símbolo de la moneda
    function obtenerSimboloMoneda(codigo) {
        const simbolos = {
            'USD': '$',
            'EUR': '€',
            'CRC': '₡',
            'MXN': '$',
            'GBP': '£',
            'JPY': '¥',
            'CNY': '¥',
            'ARS': '$',
            'COP': '$'
        };
        return simbolos[codigo] || codigo + ' ';
    }

    // Convertir precio según la tasa de cambio
    function convertirPrecio(precioUSD, moneda) {
        const tasa = tasasCambio[moneda] || 1;
        return precioUSD * tasa;
    }

    // Formatear precio según la moneda
    function formatearPrecio(precio, moneda) {
        const simbolo = obtenerSimboloMoneda(moneda);
        
        // Para CRC y JPY (monedas sin decimales)
        if (moneda === 'CRC' || moneda === 'JPY') {
            return simbolo + Math.round(precio).toLocaleString('es-CR');
        }
        
        // Para otras monedas con decimales
        return simbolo + precio.toFixed(2);
    }

    // Renderizar el menú
    function renderMenu(menuData, moneda) {
        console.log('Renderizando menú con moneda:', moneda);
        let tabContent = '';

        // Iterar sobre cada categoría del menú
        Object.keys(menuData).forEach(function(categoria, index) {
            const tabId = getCategoryId(categoria);
            const isActive = index === 0 ? 'show active' : '';

            tabContent += `
                <div class="tab-pane fade ${isActive}" id="${tabId}" role="tabpanel">
                    <div class="row gy-4" data-aos="fade-up" data-aos-delay="200">
            `;

            // Verificar si la categoría tiene platos
            if (menuData[categoria].length === 0) {
                tabContent += `
                    <div class="col-12">
                        <div class="alert alert-info text-center">
                            No hay platos disponibles en esta categoría.
                        </div>
                    </div>
                `;
            } else {
                // Iterar sobre cada plato de la categoría
                menuData[categoria].forEach(function(plato) {
                    const precioConvertido = convertirPrecio(plato.Precio, moneda);
                    const precioFormateado = formatearPrecio(precioConvertido, moneda);

                    tabContent += `
                        <div class="col-lg-6">
                            <div class="menu-item">
                                <div class="menu-item-image">
                                    <img src="${plato.Imagen}" class="img-fluid" alt="${plato.Nombre}">
                                </div>
                                <div class="menu-item-content">
                                    <div class="menu-item-header">
                                        <h4>${plato.Nombre}</h4>
                                    </div>
                                    <p>${plato.Descripción}</p>
                                    <div class="menu-item-footer">
                                        <span class="price">${precioFormateado}</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    `;
                });
            }

            tabContent += `
                    </div>
                </div>
            `;
        });

        // Insertar el contenido generado en el DOM
        $('#menuTabContent').html(tabContent);
    }

    // Mapear categorías a IDs de pestañas
    function getCategoryId(categoria) {
        const categoryMap = {
            'Entradas': 'menu-starters',
            'Platos principales': 'menu-mains',
            'Postres': 'menu-desserts',
            'Bebidas': 'menu-drinks'
        };
        return categoryMap[categoria] || 'menu-' + categoria.toLowerCase().replace(/\s+/g, '-');
    }
});