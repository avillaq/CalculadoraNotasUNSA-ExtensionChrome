document.addEventListener('DOMContentLoaded', init);
function init() {

    const urlParams = new URLSearchParams(window.location.search);
    const cursoParam = urlParams.get('curso');
    const esManual = !cursoParam || cursoParam === 'Curso Manual';
    const curso = cursoParam || 'Curso Manual';
    document.querySelector('#curso').innerText = curso;

    let colaGuardado = Promise.resolve();

    cargarDatosIniciales();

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

    document.querySelector("#btn-volver").addEventListener('click', async function (e) {
        e.preventDefault();
        await colaGuardado;
        window.location.href = 'popup.html';
    });

    async function cargarDatosIniciales() {
        let periodo = 'sin-periodo';
        let camposDesdeExtranet = new Set();

        try {
            const [session, local] = await Promise.all([
                chrome.storage.session.get(['notas']),
                chrome.storage.local.get(['info', 'pesosGuardados'])
            ]);

            periodo = (local?.info?.periodo || '').trim() || 'sin-periodo';
            const notasCurso = esManual
                ? []
                : (session?.notas || []).filter(n => n.curso === curso);
            const pesosCurso = obtenerPesosCursoGuardados(local?.pesosGuardados, {
                curso,
                esManual,
                periodo
            });

            const { campos } = CalculosUNSA.resolverCamposCalculadora(notasCurso, pesosCurso);
            camposDesdeExtranet = new Set(
                campos.filter(c => c.pesoDesdeExtranet).map(c => c.id)
            );

            campos.forEach(campo => {
                const inputNota = document.querySelector(`#${campo.id}`);
                const inputPeso = document.querySelector(`#peso-${campo.id}`);

                if (inputNota && campo.nota !== '') {
                    inputNota.value = campo.nota;
                }
                if (inputPeso && campo.peso !== '') {
                    inputPeso.value = campo.peso;
                }
                if (campo.reemplazada && inputNota) {
                    mostrarNotaAnteriorSustitutorio(inputNota, campo.nota, campo.notaOriginal);
                }
            });
        } catch (error) {
            console.error('Error al cargar notas y pesos:', error);
        }

        activarAutoGuardadoPesos(periodo, camposDesdeExtranet);
    }

    function obtenerPesosCursoGuardados(pesosGuardados, { curso: nombreCurso, esManual: manualMode, periodo }) {
        if (!pesosGuardados || typeof pesosGuardados !== 'object') return null;
        if (manualMode) {
            return pesosGuardados.manual || null;
        }
        return pesosGuardados.periodos?.[periodo]?.[nombreCurso] || null;
    }

    function leerPesosEditablesDOM(camposDesdeExtranet) {
        const mapa = {};
        CalculosUNSA.CAMPOS_PESOS.forEach(id => {
            if (camposDesdeExtranet.has(id)) return;
            const inputPeso = document.querySelector(`#peso-${id}`);
            if (inputPeso) {
                mapa[id] = inputPeso.value;
            }
        });
        return CalculosUNSA.normalizarMapaPesos(mapa);
    }

    function activarAutoGuardadoPesos(periodo, camposDesdeExtranet) {
        CalculosUNSA.CAMPOS_PESOS.forEach(id => {
            if (camposDesdeExtranet.has(id)) return;
            const inputPeso = document.querySelector(`#peso-${id}`);
            if (!inputPeso) return;

            inputPeso.addEventListener('input', function () {
                const pesosLimpios = leerPesosEditablesDOM(camposDesdeExtranet);
                encolarGuardado(() => persistirPesosCurso(periodo, pesosLimpios));
            });
        });
    }

    function encolarGuardado(tarea) {
        const siguiente = colaGuardado.then(tarea, tarea);
        colaGuardado = siguiente.catch(error => {
            console.error('Error al guardar pesos:', error);
        });
        return siguiente;
    }

    async function persistirPesosCurso(periodo, pesosLimpios) {
        const { pesosGuardados } = await chrome.storage.local.get(['pesosGuardados']);
        const base = (pesosGuardados && typeof pesosGuardados === 'object' && !Array.isArray(pesosGuardados))
            ? pesosGuardados
            : {};
        const siguiente = {
            periodos: (base.periodos && typeof base.periodos === 'object' && !Array.isArray(base.periodos))
                ? { ...base.periodos }
                : {}
        };
        if (base.manual && typeof base.manual === 'object' && !Array.isArray(base.manual)) {
            siguiente.manual = { ...base.manual };
        }

        const hayPesos = Object.keys(pesosLimpios).length > 0;
        if (esManual) {
            if (hayPesos) {
                siguiente.manual = pesosLimpios;
            } else {
                delete siguiente.manual;
            }
        } else {
            const bucketPeriodo = (siguiente.periodos[periodo] && typeof siguiente.periodos[periodo] === 'object')
                ? { ...siguiente.periodos[periodo] }
                : {};

            if (hayPesos) {
                bucketPeriodo[curso] = pesosLimpios;
            } else {
                delete bucketPeriodo[curso];
            }

            if (Object.keys(bucketPeriodo).length > 0) {
                siguiente.periodos[periodo] = bucketPeriodo;
            } else {
                delete siguiente.periodos[periodo];
            }
        }

        await chrome.storage.local.set({ pesosGuardados: siguiente });
    }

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