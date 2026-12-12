document.addEventListener('DOMContentLoaded', init);

let _notasResumen = [];

function init() {
    chrome.storage.session.get(['notas']).then(function (result) {
        let notas = result.notas;
        _notasResumen = notas || [];
        if (notas && notas.length > 0) {
            const sortSelect = document.querySelector('#sort-select');
            const orden = sortSelect ? sortSelect.value : 'mayor';
            mostrarResumenCursos(notas, orden);
        } else {
            document.querySelector('#resumen-cursos').innerHTML = '<p>No hay datos de notas disponibles</p>';
        }
    });

    document.querySelector("#btn-volver").addEventListener('click', function (e) {
        e.preventDefault();
        window.location.href = 'popup.html';
    });

    document.querySelector("#btn-imprimir").addEventListener('click', function (e) {
        e.preventDefault();
        generarPDF();
    });

    document.querySelector('#sort-select').addEventListener('change', function (e) {
        mostrarResumenCursos(_notasResumen, e.target.value);
    });
}

function mostrarResumenCursos(notas, orden = 'mayor') {
    if (!notas || notas.length === 0) {
        document.querySelector('#resumen-cursos').innerHTML = '<p>No hay datos de notas disponibles</p>';
        return;
    }

    let setCursos = new Set();
    notas.forEach(nota => {
        setCursos.add(nota.curso);
    });
    let cursos = Array.from(setCursos);

    let resumenCursos = cursos.map(curso => {
        let notasCurso = notas.filter(nota => nota.curso === curso);
        let resultados = calcularNotasCurso(notasCurso);
        return { curso, resultados };
    });

    // ordenar segun la oopcion seleccionada
    resumenCursos.sort((a, b) => {
        const na = parseFloat(a.resultados.notaFinal || 0);
        const nb = parseFloat(b.resultados.notaFinal || 0);
        if (orden === 'menor') return na - nb;
        return nb - na;
    });

    let resumenHTML = '';

    resumenCursos.forEach(({ curso, resultados }) => {

        resumenHTML += `
            <div class="curso-card">
                <h3 class="curso-titulo">${escapeHtml(curso)}</h3>
                <div class="notas-detalle">
                    <div class="nota-item">
                        <span class="nota-label">Nota Final:</span>
                        <span class="nota-valor ${getClaseNota(resultados.notaFinal, 10.5)}">${resultados.notaFinal}</span>
                    </div>
                    <div class="nota-item">
                        <span class="nota-label">Falta para 10.5:</span>
                        <span class="nota-valor">${resultados.faltante105}</span>
                    </div>
                    <div class="nota-item">
                        <span class="nota-label">Falta para 11.0:</span>
                        <span class="nota-valor">${resultados.faltante110}</span>
                    </div>
                </div>
                <div class="notas-parciales">
                    ${resultados.detalles.map(formatearDetalleParcial).join('')}
                </div>
            </div>
        `;
    });

    document.querySelector('#resumen-cursos').innerHTML = resumenHTML;
}

function escapeHtml(texto) {
    return String(texto ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function formatearDetalleParcial(detalle) {
    const parcial = escapeHtml(detalle.parcial);
    const nota = escapeHtml(detalle.nota);
    const peso = escapeHtml(detalle.peso);

    if (detalle.reemplazada) {
        const notaOriginal = escapeHtml(detalle.notaOriginal);
        return `<small>${parcial}: <s class="nota-tachada">${notaOriginal}</s> → ${nota} (${peso})</small>`;
    }

    return `<small>${parcial}: ${nota} (${peso})</small>`;
}

function calcularNotasCurso(notasCurso) {
    const resultado = CalculosUNSA.procesarNotasCurso(notasCurso);
    const detallesVisibles = resultado.detalles.filter(detalle =>
        CalculosUNSA.parseNumero(detalle.nota) !== null &&
        CalculosUNSA.parseNumero(detalle.peso) !== null
    );

    return {
        notaFinal: resultado.notaFinal,
        faltante105: resultado.faltante105,
        faltante110: resultado.faltante110,
        detalles: detallesVisibles
    };
}

function getClaseNota(nota, minima) {
    return parseFloat(nota) >= minima ? 'nota-aprobada' : 'nota-desaprobada';
}

async function getInfoEstudiante() {
    const local = await chrome.storage.local.get(['info']);
    return local.info || {};
}

async function generarPDF() {
    const original = document.querySelector('#resumen-cursos');

    // clon temporal
    const clon = original.cloneNode(true);
    clon.id = 'resumen-pdf-temp';
    clon.classList.add('pdf-grid');

    // contenedor del pdf
    const contenedorPDF = document.createElement('div');

    const infoEstudiante = await getInfoEstudiante();

    // encabezado
    const encabezado = document.createElement('div');
    encabezado.className = 'pdf-header';
    encabezado.innerHTML = `
            <h2>Resumen de Notas - UNSA</h2>
            <div class="info-estudiante">
                <p><strong>Estudiante:</strong> ${infoEstudiante.nombreEstudiante || 'No disponible'}</p>
                <p><strong>Carrera:</strong> ${infoEstudiante.carrera || 'No disponible'}</p>
                <p><strong>Periodo:</strong> ${infoEstudiante.periodo || 'No disponible'}</p>
            </div>
            <p class="fecha-generacion">${new Date().toLocaleDateString('es-PE', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    })}</p>
        `;

    contenedorPDF.appendChild(encabezado);
    contenedorPDF.appendChild(clon);
    document.body.appendChild(contenedorPDF);

    const opciones = {
        margin: [8, 8, 8, 8],
        filename: `resumen-notas-${new Date().toISOString().slice(0, 10)}.pdf`,
        image: { type: 'jpeg', quality: 1 },
        html2canvas: { scale: 3, useCORS: true },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
    };

    const limpiar = () => {
        document.body.removeChild(contenedorPDF);
    };

    html2pdf().set(opciones).from(contenedorPDF).toPdf().get('pdf')
        .then(function (pdf) {
            const filename = opciones.filename;
            const cardCount = clon.querySelectorAll('.curso-card').length;

            let totalPages = pdf.internal.getNumberOfPages();

            // si hay mas de 9 cards, se elimina la ultima pagina en blanco
            if (cardCount <= 9 && totalPages > 1) {
                try { pdf.deletePage(totalPages); } catch (e) { }
            }

            try { pdf.save(filename); } finally { limpiar(); }
        })
        .catch(limpiar);
}