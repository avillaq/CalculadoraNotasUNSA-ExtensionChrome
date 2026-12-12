document.addEventListener('DOMContentLoaded', init);
function init() {

    const urlParams = new URLSearchParams(window.location.search);
    const curso = urlParams.get('curso');
    document.querySelector('#curso').innerText = curso;

    if (curso !== 'Curso Manual') {
        chrome.storage.session.get(['notas']).then(function (result) {
            const notasCurso = result.notas?.filter(n => n.curso === curso);
            if (notasCurso && notasCurso.length > 0) {
                const { detalles } = CalculosUNSA.procesarNotasCurso(notasCurso);
                detalles.forEach(item => {
                    if (!item.id) return;

                    const inputNota = document.querySelector(`#${item.id}`);
                    const inputPeso = document.querySelector(`#peso-${item.id}`);

                    if (inputNota && item.nota !== undefined) {
                        inputNota.value = item.nota;
                    }
                    if (inputPeso && item.peso !== undefined) {
                        inputPeso.value = item.peso.replace('%', '').trim();
                    }
                    if (item.reemplazada && inputNota) {
                        mostrarNotaAnteriorSustitutorio(inputNota, item.nota, item.notaOriginal);
                    }
                });
            }
        });
    }

    document.querySelector("#calcular").addEventListener('click', function (e) {
        e.preventDefault();
        // Limpiar animaciones anteriores
        document.querySelector("#nota-final").classList.remove('show');
        document.querySelector("#nota-faltante").classList.remove('show');

        const entradas = [];
        for (let i = 1; i <= 3; i++) {
            entradas.push({
                nota: document.querySelector(`#continua${i}`).value,
                peso: document.querySelector(`#peso-continua${i}`).value
            });
            entradas.push({
                nota: document.querySelector(`#examen${i}`).value,
                peso: document.querySelector(`#peso-examen${i}`).value
            });
        }

        const notaFinal = CalculosUNSA.calcularNotaPonderada(entradas).toFixed(2);
        document.querySelector("#nota-final").innerHTML = `NOTA FINAL: ${notaFinal}`;

        mostrarNotaFaltante(notaFinal);

        // Añadir animaciones despues de un pequeño delay
        setTimeout(() => {
            document.querySelector("#nota-final").classList.add('show');
            document.querySelector("#nota-faltante").classList.add('show');

            window.scrollTo({
                top: document.documentElement.scrollHeight || document.body.scrollHeight,
                behavior: 'smooth'
            });
        }, 100);
    });

    document.querySelector("#btn-volver").addEventListener('click', function (e) {
        e.preventDefault();
        window.location.href = 'popup.html';
    });

    function mostrarNotaAnteriorSustitutorio(inputNota, notaSusti, notaOriginal) {
        const inputGroup = inputNota.parentElement;
        if (!inputGroup) return;

        const notaAnterior = document.createElement('s');
        notaAnterior.className = 'nota-anterior-susti';
        notaAnterior.textContent = notaOriginal;
        notaAnterior.title = `Nota anterior (${notaOriginal}) reemplazada por examen sustitutorio (${notaSusti})`;
        inputGroup.insertBefore(notaAnterior, inputNota);

        const sustiNum = CalculosUNSA.parseNumero(notaSusti);
        inputNota.addEventListener('input', function () {
            const actualNum = CalculosUNSA.parseNumero(inputNota.value);
            notaAnterior.hidden = actualNum === null || actualNum !== sustiNum;
        });
    }

    function mostrarNotaFaltante(notaFinal) {
        const notaMinima = document.querySelector("#nota-minima").value;
        if (notaMinima) {
            const notaFaltante = CalculosUNSA.calcularNotaFaltante(notaFinal, notaMinima);
            document.querySelector("#nota-faltante").innerHTML = `NOTA FALTANTE: ${notaFaltante.toFixed(2)}`;
        }
    }
}