// Antes de pintar: tema, animaciones y menu. Y si otra pagina mete a Atlas en un marco para engañar a alguien, no se muestra.
if (window.top !== window.self) { document.documentElement.hidden = true; try { window.top.location = window.self.location.href; } catch (e) { /* queda oculto */ } }
try { const r = document.documentElement, l = k => localStorage['atlas.' + k], t = l('tema'); if (t === 'claro' || t === 'oscuro') r.dataset.tema = t; if (l('animar') === '0') r.classList.add('quieto'); if (l('plegado') === '1') r.classList.add('plegado'); } catch (e) { /* sin memoria */ }
