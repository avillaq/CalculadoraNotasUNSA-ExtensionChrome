/**
 * Utilidades compartidas para el procesamiento y cálculo de notas UNSA,
 * incluyendo la aplicación del examen sustitutorio.
 */
(function (root) {
    'use strict';

    const CAMPOS_PESOS = [
        'continua1',
        'examen1',
        'continua2',
        'examen2',
        'continua3',
        'examen3'
    ];

    /**
     * Convierte un valor numérico o porcentaje (ej. "10%", "8", "10.5") a número.
     * Retorna null si está vacío o no es un número finito válido.
     */
    function parseNumero(valor) {
        if (valor === null || valor === undefined) return null;
        const limpio = String(valor).replace('%', '').trim();
        if (limpio === '') return null;
        const numero = Number(limpio);
        return Number.isFinite(numero) ? numero : null;
    }

    /**
     * Indica si el nombre del parcial corresponde a un examen sustitutorio.
     */
    function esExamenSustitutorio(parcial) {
        if (!parcial) return false;
        return /SUSTITUTORIO/i.test(String(parcial));
    }

    /**
     * Devuelve el identificador del campo ('continua1'..'examen3'),
     * 'sustitutorio' para examen sustitutorio, o null si no coincide.
     */
    function getTipoIdentificador(parcial) {
        if (!parcial) return null;
        const texto = String(parcial).trim();
        if (esExamenSustitutorio(texto)) {
            return 'sustitutorio';
        }
        const continuaMatch = texto.match(/EVAL\.\s*CONTINUA\s*(\d)/i);
        if (continuaMatch) {
            return 'continua' + continuaMatch[1];
        }
        const examenMatch = texto.match(/EXAMEN\s*(\d)/i);
        if (examenMatch) {
            return 'examen' + examenMatch[1];
        }
        return null;
    }

    /**
     * Selecciona cuál examen (1 o 2) debe ser reemplazado por el sustitutorio.
     * Siempre elige la menor nota entre Examen 1 y Examen 2; en empate elige Examen 1.
     */
    function seleccionarObjetivoSustitutorio(itemE1, itemE2) {
        const notaE1 = parseNumero(itemE1?.nota);
        const notaE2 = parseNumero(itemE2?.nota);

        if (notaE1 !== null && notaE2 !== null) {
            return notaE1 <= notaE2 ? 'examen1' : 'examen2';
        }
        if (notaE1 !== null) return 'examen1';
        if (notaE2 !== null) return 'examen2';
        return null;
    }

    /**
     * Calcula la suma ponderada de una lista de entradas { nota, peso }.
     */
    function calcularNotaPonderada(entradas) {
        if (!Array.isArray(entradas)) return 0.0;
        let notaFinal = 0.0;
        entradas.forEach(item => {
            const notaNum = parseNumero(item?.nota);
            const pesoNum = parseNumero(item?.peso);
            if (notaNum !== null && pesoNum !== null) {
                notaFinal += (notaNum * pesoNum) / 100.0;
            }
        });
        return notaFinal;
    }

    /**
     * Calcula cuánto falta para alcanzar la nota mínima aprobatoria.
     */
    function calcularNotaFaltante(notaFinal, notaMinima) {
        const finalNum = parseNumero(notaFinal);
        const minimaNum = parseNumero(notaMinima);
        if (finalNum === null || minimaNum === null) return 0.0;
        return Math.max(0, minimaNum - finalNum);
    }

    /**
     * Procesa las filas crudas de un curso: aplica la regla del examen sustitutorio
     * de forma no destructiva y calcula la nota final efectiva y los faltantes.
     */
    function procesarNotasCurso(notasCurso) {
        const lista = Array.isArray(notasCurso) ? notasCurso : [];

        let itemE1 = null;
        let itemE2 = null;
        let itemSusti = null;

        const clasificados = lista.map(item => {
            const id = getTipoIdentificador(item?.parcial);
            if (id === 'examen1') itemE1 = item;
            if (id === 'examen2') itemE2 = item;
            if (id === 'sustitutorio' && parseNumero(item?.nota) !== null) {
                itemSusti = item;
            }
            return { item, id };
        });

        const notaSustiStr = itemSusti ? String(itemSusti.nota).trim() : null;
        const objetivoId = itemSusti ? seleccionarObjetivoSustitutorio(itemE1, itemE2) : null;
        const sustiAplicado = Boolean(itemSusti && objetivoId);

        let notaOriginalObjetivo = null;
        const detalles = [];

        clasificados.forEach(({ item, id }) => {
            if (id === 'sustitutorio' && sustiAplicado) {
                return;
            }

            const notaCruda = item?.nota !== undefined && item?.nota !== null
                ? String(item.nota).trim()
                : '';
            const reemplazada = Boolean(sustiAplicado && id === objetivoId);

            if (reemplazada) {
                notaOriginalObjetivo = notaCruda;
            }

            detalles.push({
                id,
                parcial: item?.parcial || '',
                nota: reemplazada ? notaSustiStr : notaCruda,
                notaOriginal: notaCruda,
                peso: item?.peso !== undefined && item?.peso !== null ? String(item.peso).trim() : '',
                reemplazada
            });
        });

        const notaFinal = calcularNotaPonderada(detalles).toFixed(2);
        const faltante105 = calcularNotaFaltante(notaFinal, 10.5).toFixed(2);
        const faltante110 = calcularNotaFaltante(notaFinal, 11.0).toFixed(2);

        return {
            notaFinal,
            faltante105,
            faltante110,
            detalles,
            sustitutorio: {
                aplicado: sustiAplicado,
                objetivoId,
                notaOriginal: notaOriginalObjetivo,
                notaSusti: sustiAplicado ? notaSustiStr : null
            }
        };
    }

    /**
     * Normaliza un mapa { campo: peso } conservando únicamente pesos numéricos válidos (0 a 100).
     */
    function normalizarMapaPesos(mapaPesos) {
        const resultado = {};
        if (!mapaPesos || typeof mapaPesos !== 'object') return resultado;

        CAMPOS_PESOS.forEach(id => {
            const numero = parseNumero(mapaPesos[id]);
            if (numero !== null && numero >= 0 && numero <= 100) {
                resultado[id] = String(numero);
            }
        });
        return resultado;
    }

    /**
     * Combina las notas/pesos oficiales de la extranet con pesos guardados localmente.
     * La extranet siempre tiene prioridad: los pesos guardados solo rellenan campos sin peso oficial.
     */
    function resolverCamposCalculadora(notasCurso, pesosGuardados) {
        const { detalles } = procesarNotasCurso(notasCurso);
        const mapa = {};

        CAMPOS_PESOS.forEach(id => {
            mapa[id] = {
                id,
                nota: '',
                peso: '',
                pesoDesdeExtranet: false,
                notaOriginal: '',
                reemplazada: false
            };
        });

        detalles.forEach(item => {
            if (!item.id || !mapa[item.id]) return;

            const campo = mapa[item.id];
            campo.nota = item.nota !== undefined && item.nota !== null ? String(item.nota).trim() : '';
            campo.notaOriginal = item.notaOriginal !== undefined && item.notaOriginal !== null
                ? String(item.notaOriginal).trim()
                : '';
            campo.reemplazada = Boolean(item.reemplazada);

            const pesoNum = parseNumero(item.peso);
            if (pesoNum !== null) {
                campo.peso = String(item.peso).replace('%', '').trim();
                campo.pesoDesdeExtranet = true;
            }
        });

        const pesosLimpios = normalizarMapaPesos(pesosGuardados);
        CAMPOS_PESOS.forEach(id => {
            if (!mapa[id].pesoDesdeExtranet && Object.prototype.hasOwnProperty.call(pesosLimpios, id)) {
                mapa[id].peso = pesosLimpios[id];
            }
        });

        return {
            campos: CAMPOS_PESOS.map(id => mapa[id])
        };
    }

    const api = {
        CAMPOS_PESOS,
        parseNumero,
        esExamenSustitutorio,
        getTipoIdentificador,
        calcularNotaPonderada,
        calcularNotaFaltante,
        procesarNotasCurso,
        normalizarMapaPesos,
        resolverCamposCalculadora
    };

    root.CalculosUNSA = api;
    if (typeof module !== 'undefined' && module.exports) {
        module.exports = api;
    }
})(typeof window !== 'undefined' ? window : globalThis);
