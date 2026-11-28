document.addEventListener('DOMContentLoaded', () => {
    const inputA = document.getElementById('val-a');
    const inputB = document.getElementById('val-b');
    const choices = [...document.querySelectorAll('input[name="product-type"]')];
    const formulaDisplay = document.getElementById('formula-display');
    const visualization = document.getElementById('visualization');
    const legend = document.getElementById('legend');
    const steps = document.getElementById('explanation-steps');
    const notice = document.getElementById('geometry-notice');
    const fullscreenButton = document.getElementById('fullscreen-button');
    const status = document.getElementById('app-status');
    const highlightDescription = document.getElementById('highlight-description');
    const controls = document.getElementById('learning-controls');
    const presets = document.getElementById('preset-list');
    const number = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 });
    const fmt = value => number.format(value);
    const titles = { 'sum-square': 'Quadrado da soma', 'diff-square': 'Quadrado da diferença', 'sum-diff-prod': 'Soma pela diferença' };
    const examples = {
        'sum-square': [{ label: '32² = (30 + 2)²', a: 30, b: 2 }, { label: '15² = (10 + 5)²', a: 10, b: 5 }],
        'diff-square': [{ label: '49² = (50 − 1)²', a: 50, b: 1 }, { label: '18² = (20 − 2)²', a: 20, b: 2 }],
        'sum-diff-prod': [{ label: '51 × 49 = (50 + 1)(50 − 1)', a: 50, b: 1 }, { label: '22 × 18 = (20 + 2)(20 − 2)', a: 20, b: 2 }]
    };
    let pinned = null, hovering = null, showError = false, diffStep = 3;
    let productMoved = false, animationTimer = null;
    const type = () => choices.find(choice => choice.checked).value;
    const values = () => [Number(inputA.value), Number(inputB.value)];
    const svg = (description, content, height = 510) =>
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 520 ' + height + '" role="group" aria-label="' + description + '">' +
        '<title>' + description + '</title>' + content + '</svg>';
    const label = (x, y, text, light = false) => '<text x="' + x + '" y="' + y + '" class="shape-label' + (light ? ' label-light' : '') + '">' + text + '</text>';
    function rect(x, y, width, height, color, text = '', light = false) {
        return '<rect x="' + x + '" y="' + y + '" width="' + width + '" height="' + height + '" class="area-shape fill-' + color + '"/>' +
            (text && width >= 52 && height >= 35 ? label(x + width / 2, y + height / 2, text, light) : '');
    }
    function region(term, description, content) {
        return '<g class="region" data-term="' + term + '" role="button" tabindex="0" aria-label="' + description + '" aria-pressed="false">' + content + '</g>';
    }
    function term(id, text, title) {
        return '<button type="button" class="formula-term term-' + id + '" data-term="' + id + '" aria-label="' + title + '" aria-pressed="false">' + text + '</button>';
    }
    function dimension(x, y, length, text, vertical = false) {
        const endX = vertical ? x : x + length, endY = vertical ? y + length : y;
        const ticks = vertical ? 'M ' + (x - 5) + ' ' + y + ' H ' + (x + 5) + ' M ' + (x - 5) + ' ' + endY + ' H ' + (x + 5) :
            'M ' + x + ' ' + (y - 5) + ' V ' + (y + 5) + ' M ' + endX + ' ' + (y - 5) + ' V ' + (y + 5);
        const tx = vertical ? x - 24 : x + length / 2, ty = vertical ? y + length / 2 : y - 18;
        // Short segments keep their dimension ticks, while their names remain in the legend.
        return '<path class="dimension" d="M ' + x + ' ' + y + ' L ' + endX + ' ' + endY + ' ' + ticks + '"/>' +
            (length >= 38 ? '<text x="' + tx + '" y="' + ty + '"' + (vertical ? ' transform="rotate(-90 ' + tx + ' ' + ty + ')"' : '') + ' class="dimension-label">' + text + '</text>' : '');
    }
    const outline = (x, y, width, height) => '<rect x="' + x + '" y="' + y + '" width="' + width + '" height="' + height + '" class="figure-outline"/>';
    function showLegend(items) {
        legend.innerHTML = items.map(([color, text]) => '<li><span class="swatch swatch-' + color + '" aria-hidden="true"></span><span>' + text + '</span></li>').join('');
    }
    function showSteps(items) {
        steps.innerHTML = items.map(([title, text]) => '<li><strong>' + title + '</strong>' + text + '</li>').join('');
    }
    function drawSum(a, b) {
        const scale = 360 / (a + b), A = a * scale, B = b * scale, x = 80, y = 80;
        const content = region('a', 'Quadrado a ao quadrado', rect(x, y, A, A, 'a', 'a²')) +
            region('ab', 'Primeiro retângulo ab', rect(x + A, y, B, A, 'ab', 'ab')) +
            region('ab', 'Segundo retângulo ab', rect(x, y + A, A, B, 'ab', 'ab')) +
            region('b', 'Quadrado b ao quadrado', rect(x + A, y + A, B, B, 'b', 'b²', true)) +
            outline(x, y, 360, 360) + dimension(x, y - 15, A, 'a') + dimension(x + A, y - 15, B, 'b') +
            dimension(x - 14, y, A, 'a', true) + dimension(x - 14, y + A, B, 'b', true) + dimension(x, y + 406, 360, 'a + b = ' + fmt(a + b));
        visualization.innerHTML = '<figure class="figure">' + svg('Quadrado dividido em a², dois retângulos ab e b².', content) + '</figure>';
        showLegend([['a', 'a² = ' + fmt(a * a)], ['ab', '2 · ab = ' + fmt(2 * a * b)], ['b', 'b² = ' + fmt(b * b)]]);
    }
    function drawDifference(a, b) {
        const scale = 360 / a, B = b * scale, D = (a - b) * scale, x = 80, y = 80;
        let content = region('a', 'Quadrado inicial a ao quadrado', rect(x, y, 360, 360, 'a'));
        {
            content += '<g class="difference-layers' + (diffStep === 1 ? ' is-inactive' : '') + '"><rect x="' + x + '" y="' + y + '" width="' + D + '" height="' + D + '" class="difference-result"/>' +
                region('ab', 'Duas faixas ab com interseção contada duas vezes',
                    '<rect x="' + (x + D) + '" y="' + y + '" width="' + B + '" height="360" class="removed-band"/>' +
                    '<rect x="' + x + '" y="' + (y + D) + '" width="360" height="' + B + '" class="removed-band"/>') +
                region('b', 'Interseção b ao quadrado, contada duas vezes',
                    '<rect x="' + (x + D) + '" y="' + (y + D) + '" width="' + B + '" height="' + B + '" class="overlap-square' + (diffStep === 3 ? ' corrected' : '') + '"/>' +
                    (B > 45 ? label(x + D + B / 2, y + D + B / 2, 'b²') : '')) + '</g>';
        }
        content += outline(x, y, 360, 360) + dimension(x, y - 15, D, 'a − b') + dimension(x + D, y - 15, B, 'b') +
            dimension(x - 14, y, 360, 'a = ' + fmt(a), true) + dimension(x, y + 406, 360, 'a = ' + fmt(a));
        visualization.innerHTML = '<figure class="figure">' + svg('Quadrado de lado a com faixas de largura b e interseção b².', content) + '</figure>';
        showLegend([['a', 'Quadrado inicial: a² = ' + fmt(a * a)], ['cut', 'Duas faixas: 2ab = ' + fmt(2 * a * b)], ['b', 'Interseção: b² = ' + fmt(b * b)], ['result', 'Área final: (a − b)² = ' + fmt((a - b) ** 2)]]);
    }
    function drawProduct(a, b) {
        const scale = 360 / (a + b), A = a * scale, B = b * scale, D = (a - b) * scale, x = 80, y = 80;
        const fixed = region('a', 'Parte fixa do quadrado a ao quadrado', rect(x, y, A, D, 'a', '1'));
        // The moving rectangle has dimensions (a − b) × b. Rotating +90°
        // and translating its origin to x + a + b fits it beside the fixed piece.
        const moving = '<g id="moving-piece" class="moving-piece' + (productMoved ? ' is-moved' : '') + '" style="--start-x:' + x + 'px;--start-y:' + (y + D) + 'px;--end-x:' + (x + A + B) + 'px;--end-y:' + y + 'px">' +
            region('a', 'Peça móvel pertencente ao quadrado a ao quadrado', rect(0, 0, D, B, 'ab', '2')) + '</g>';
        const cut = '<g class="cut-corner' + (productMoved ? ' is-moved' : '') + '">' + region('b', 'Quadrado b ao quadrado retirado', rect(x + D, y + D, B, B, 'cut', '−b²') +
            '<path d="M ' + (x + D) + ' ' + (y + D) + ' L ' + (x + A) + ' ' + (y + A) + ' M ' + (x + A) + ' ' + (y + D) + ' L ' + (x + D) + ' ' + (y + A) + '" class="cut-cross"/>') + '</g>';
        const content = fixed + moving + cut + dimension(x, y - 15, A, 'a = ' + fmt(a)) + dimension(x - 14, y, A, 'a', true);
        visualization.innerHTML = '<figure class="figure">' + svg('Recorte do quadrado a²: a peça 2 gira e se encaixa ao lado da peça 1.', content, 500) + '</figure>';
        showLegend([['a', 'Peça 1: a(a − b) = ' + fmt(a * (a - b))], ['ab', 'Peça 2: b(a − b) = ' + fmt(b * (a - b))], ['cut', 'Quadrado retirado: b² = ' + fmt(b * b)]]);
    }
    function explainHighlight(id) {
        const [a, b] = values(), t = type(), fa = fmt(a), fb = fmt(b);
        if (id === 'a') return 'a² = ' + fa + ' · ' + fa + ' = ' + fmt(a * a) + (t === 'sum-diff-prod' ? ' (quadrado inicial antes do recorte).' : '.');
        if (id === 'ab') return 'Cada faixa: a · b = ' + fa + ' · ' + fb + ' = ' + fmt(a * b) + '; duas faixas: 2ab = ' + fmt(2 * a * b) + (t === 'diff-square' ? '. O canto comum pertence às duas faixas.' : '.');
        return 'b² = ' + fb + ' · ' + fb + ' = ' + fmt(b * b) + (t === 'diff-square' ? ' (interseção devolvida uma vez).' : t === 'sum-diff-prod' ? ' (área retirada).' : '.');
    }
    function applyHighlight() {
        const current = hovering || pinned || (showError && type() === 'sum-square' ? 'ab' : null);
        for (const root of [formulaDisplay, visualization]) {
            root.classList.toggle('has-highlight', Boolean(current));
            root.querySelectorAll('[data-term]').forEach(el => {
                const inFigure = el.classList.contains('region');
                // The removed corner belongs to a², and also to both overlapping ab bands.
                const selected = el.dataset.term === current || (inFigure && el.dataset.term === 'b' &&
                    ((type() === 'sum-diff-prod' && current === 'a') || (type() === 'diff-square' && current === 'ab')));
                el.classList.toggle('is-highlighted', selected);
                el.setAttribute('aria-pressed', String(el.dataset.term === pinned));
            });
        }
        visualization.classList.toggle('show-step-layers', type() === 'diff-square' && (current === 'ab' || current === 'b'));
        visualization.classList.toggle('show-missing', showError && type() === 'sum-square');
        highlightDescription.textContent = current ? explainHighlight(current) + (pinned === current ? ' Destaque fixado; selecione novamente para soltar.' : '') : 'Passe o mouse, toque ou use o teclado para relacionar fórmula e figura.';
    }
    function renderControls(a, b) {
        const t = type(), valid = a > b;
        if (t === 'sum-square') {
            controls.innerHTML = '<button type="button" class="button button-learning" data-action="error" aria-pressed="' + showError + '">Por que não é a² + b²?</button>' +
                (showError ? '<div class="comparison"><strong>Compare as áreas</strong><span>Correto: (a + b)² = <b>' + fmt((a + b) ** 2) + '</b></span><span>Erro comum: a² + b² = <b>' + fmt(a * a + b * b) + '</b></span><span>Diferença perdida (2ab): <b>' + fmt(2 * a * b) + '</b></span></div>' : '');
        } else if (t === 'diff-square' && valid) {
            const captions = ['Quadrado inteiro: começamos com a².', 'Retiramos duas faixas ab. O canto b² foi subtraído duas vezes.', 'Devolvemos b² uma vez: sobra o quadrado (a − b)².'];
            controls.innerHTML = '<div class="step-controls" aria-label="Passos do quadrado da diferença">' + [1, 2, 3].map(n => '<button type="button" class="button button-learning" data-action="step" data-step="' + n + '" aria-pressed="' + (diffStep === n) + '">Passo ' + n + '</button>').join('') + '</div><p class="step-caption" role="status">' + captions[diffStep - 1] + '</p>';
        } else if (t === 'sum-diff-prod' && valid) {
            controls.innerHTML = '<div class="step-controls"><button type="button" class="button button-learning" data-action="animate" aria-pressed="' + productMoved + '">Animar recorte e encaixe</button><button type="button" class="button button-learning" data-action="initial" aria-label="Voltar ao estado inicial do recorte"' + (!productMoved ? ' disabled' : '') + '>Voltar ao início</button></div><p id="animation-caption" class="step-caption" role="status">' + (productMoved ? 'A peça 2 foi girada e encaixada: a base é a + b e a altura é a − b.' : 'Estado inicial: retire b² do quadrado e observe a peça 2 na base.') + '</p>';
        } else controls.replaceChildren();
    }
    function render() {
        const t = type(), [a, b] = values(), fa = fmt(a), fb = fmt(b);
        document.getElementById('a-display').value = fa; document.getElementById('b-display').value = fb;
        inputA.setAttribute('aria-valuetext', fa); inputB.setAttribute('aria-valuetext', fb);
        document.getElementById('visual-title').textContent = titles[t];
        presets.innerHTML = examples[t].map((item, i) => '<button type="button" class="preset" data-preset="' + i + '" aria-pressed="' + (a === item.a && b === item.b) + '">' + item.label + '</button>').join('');
        let symbolic, numeric, total;
        if (t === 'sum-square') {
            symbolic = '(a + b)² = ' + term('a', 'a²', 'a ao quadrado') + ' + ' + term('ab', '2ab', 'dois ab') + ' + ' + term('b', 'b²', 'b ao quadrado');
            total = (a + b) ** 2; numeric = '(' + fa + ' + ' + fb + ')² = ' + fmt(a * a) + ' + ' + fmt(2 * a * b) + ' + ' + fmt(b * b);
            document.getElementById('explore-tip').textContent = 'Por que aparecem dois retângulos de área a · b?';
            showSteps([['Some os lados', 'O quadrado maior tem lado a + b. Sua área é (a + b)².'], ['Observe as quatro partes', 'Há um quadrado a², dois retângulos ab e um quadrado b².'], ['Some as áreas', 'As partes preenchem o quadrado: a² + ab + ab + b² = a² + 2ab + b².']]);
        } else if (t === 'diff-square') {
            symbolic = '(a − b)² = ' + term('a', 'a²', 'a ao quadrado') + ' ' + term('ab', '− 2ab', 'menos dois ab') + ' + ' + term('b', 'b²', 'mais b ao quadrado');
            total = (a - b) ** 2; numeric = '(' + fa + ' − ' + fb + ')² = ' + fmt(a * a) + ' − ' + fmt(2 * a * b) + ' + ' + fmt(b * b);
            document.getElementById('explore-tip').textContent = 'Por que somamos b² depois de subtrair as duas faixas?';
            showSteps([['Comece com a²', 'Parta de um quadrado de lado a e marque duas faixas de largura b.'], ['Retire as duas faixas', 'Cada faixa tem área ab. Ao subtrair 2ab, o canto b² é contado duas vezes.'], ['Corrija a contagem', 'Some b² uma vez. Resta o quadrado de lado a − b: a² − 2ab + b².']]);
        } else {
            symbolic = '(a + b)(a − b) = ' + term('a', 'a²', 'a ao quadrado') + ' ' + term('b', '− b²', 'menos b ao quadrado');
            total = a * a - b * b; numeric = '(' + fa + ' + ' + fb + ') · (' + fa + ' − ' + fb + ') = ' + fmt(a * a) + ' − ' + fmt(b * b);
            document.getElementById('explore-tip').textContent = 'As peças mudam de posição, mas a soma de suas áreas muda?';
            showSteps([['Retire b²', 'Do quadrado a², retire o quadrado b². A região que sobra tem forma de L.'], ['Reorganize as peças', 'A peça 1 mede a por a − b. Gire a peça 2, de medidas a − b por b, e encaixe à direita.'], ['Reconheça o retângulo', 'A base é a + b e a altura é a − b. Assim, (a + b)(a − b) = a² − b².']]);
        }
        formulaDisplay.innerHTML = '<div class="symbolic-formula">' + symbolic + '</div><div class="numeric-formula">' + numeric + ' = <strong id="area-result">' + fmt(total) + '</strong></div>';
        formulaDisplay.dataset.result = String(total);
        notice.hidden = true;
        if (t !== 'sum-square' && a <= b) {
            notice.hidden = false;
            notice.textContent = a === b ? 'Quando a = b, a diferença é zero. A figura tem área nula; a identidade continua válida.' : 'Para esta construção com comprimentos positivos, escolha a > b. A identidade algébrica acima continua válida para os valores escolhidos.';
            visualization.innerHTML = '<div class="empty-state"><span class="empty-symbol" aria-hidden="true">' + (a === b ? '0' : 'a > b') + '</span><p>' + (a === b ? 'Aumente a ou diminua b para explorar uma figura com área positiva.' : 'Mude os valores nos controles para voltar a visualizar a construção.') + '</p></div>';
            legend.replaceChildren();
        } else if (t === 'sum-square') drawSum(a, b);
        else if (t === 'diff-square') drawDifference(a, b);
        else drawProduct(a, b);
        renderControls(a, b); applyHighlight();
    }
    function resetTransient() {
        clearTimeout(animationTimer); animationTimer = null; productMoved = false; diffStep = 3; pinned = null; hovering = null;
    }
    choices.forEach(choice => choice.addEventListener('change', () => { resetTransient(); showError = false; render(); }));
    [inputA, inputB].forEach(input => input.addEventListener('input', () => { resetTransient(); render(); }));
    presets.addEventListener('click', event => {
        const btn = event.target.closest('[data-preset]'); if (!btn) return;
        const example = examples[type()][Number(btn.dataset.preset)];
        inputA.value = example.a; inputB.value = example.b; resetTransient(); render();
        status.textContent = 'Exemplo selecionado: ' + example.label + '.';
    });
    controls.addEventListener('click', event => {
        const btn = event.target.closest('[data-action]'); if (!btn) return;
        const action = btn.dataset.action;
        if (action === 'error') { showError = !showError; pinned = null; hovering = null; render(); }
        if (action === 'step') { diffStep = Number(btn.dataset.step); pinned = null; hovering = null; render(); }
        if (action === 'animate' && !productMoved) {
            productMoved = true; btn.setAttribute('aria-pressed', 'true');
            controls.querySelector('[data-action="initial"]').disabled = false;
            const piece = document.getElementById('moving-piece');
            const corner = visualization.querySelector('.cut-corner');
            document.getElementById('animation-caption').textContent = 'A peça 2 gira 90° e desliza para a lateral.';
            requestAnimationFrame(() => { if (productMoved && piece.isConnected) { piece.classList.add('is-moved'); corner.classList.add('is-moved'); } });
            animationTimer = setTimeout(() => { const caption = document.getElementById('animation-caption'); if (caption) caption.textContent = 'Peça encaixada: a base é a + b e a altura é a − b.'; }, 1450);
        }
        if (action === 'initial') { clearTimeout(animationTimer); productMoved = false; const piece = document.getElementById('moving-piece'); const corner = visualization.querySelector('.cut-corner'); piece.classList.remove('is-moved'); corner.classList.remove('is-moved'); controls.querySelector('[data-action="animate"]').setAttribute('aria-pressed', 'false'); btn.disabled = true; document.getElementById('animation-caption').textContent = 'A peça 2 retorna à posição inicial.'; }
    });
    [formulaDisplay, visualization].forEach(root => {
        const getTerm = event => event.target.closest('[data-term]');
        root.addEventListener('pointerover', event => { const el = getTerm(event); if (el && event.pointerType !== 'touch') { hovering = el.dataset.term; applyHighlight(); } });
        root.addEventListener('pointerout', event => { const el = getTerm(event); if (el && (!event.relatedTarget || !el.contains(event.relatedTarget))) { hovering = null; applyHighlight(); } });
        root.addEventListener('focusin', event => { const el = getTerm(event); if (el) { hovering = el.dataset.term; applyHighlight(); } });
        root.addEventListener('focusout', event => { if (getTerm(event)) { hovering = null; applyHighlight(); } });
        root.addEventListener('click', event => { const el = getTerm(event); if (!el) return; pinned = pinned === el.dataset.term ? null : el.dataset.term; hovering = null; applyHighlight(); });
        root.addEventListener('keydown', event => { const el = getTerm(event); if (el && el.tagName.toLowerCase() !== 'button' && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); el.dispatchEvent(new MouseEvent('click', { bubbles: true })); } });
    });
    document.getElementById('reset-button').addEventListener('click', () => {
        inputA.value = '5'; inputB.value = '3'; choices[0].checked = true; resetTransient(); showError = false; render();
        status.textContent = 'Exemplo reiniciado. Quadrado da soma, a = 5 e b = 3.';
    });
    if (document.fullscreenEnabled && document.documentElement.requestFullscreen) {
        fullscreenButton.hidden = false;
        fullscreenButton.addEventListener('click', async () => {
            try { if (document.fullscreenElement) await document.exitFullscreen(); else await document.documentElement.requestFullscreen(); }
            catch { status.textContent = 'Não foi possível abrir a tela cheia neste navegador.'; }
        });
        document.addEventListener('fullscreenchange', () => {
            fullscreenButton.innerHTML = document.fullscreenElement ? 'Sair da tela cheia <span aria-hidden="true">⛶</span>' : 'Tela cheia <span aria-hidden="true">⛶</span>';
            fullscreenButton.setAttribute('aria-pressed', String(Boolean(document.fullscreenElement)));
        });
        fullscreenButton.setAttribute('aria-pressed', 'false');
    }
    render();
});
