# Política de Privacidad – Calculadora de Notas UNSA

**Última actualización:** 15 de octubre de 2026  
**Extensión:** Calculadora de Notas UNSA  
**Desarrollador:** Alexander VQ  
**Contacto:** [villafuertequispealex@gmail.com](mailto:villafuertequispealex@gmail.com)  

---

## 1. Introducción y Compromiso
La extensión **Calculadora de Notas UNSA** ha sido desarrollada con el objetivo de ayudar a los estudiantes de la **Universidad Nacional de San Agustín de Arequipa (UNSA)** a consultar, calcular y proyectar sus calificaciones académicas de forma transparente, rápida y segura.

La privacidad y seguridad de los usuarios es una prioridad fundamental. Esta política detalla qué información maneja la extensión, cómo se procesa y las razones técnicas por las que se solicitan permisos en el navegador.

---

## 2. Finalidad Única (Single Purpose)
De conformidad con las Políticas del Programa para Desarrolladores de Chrome Web Store, la extensión cumple con una **única finalidad**:

> Permitir a los estudiantes de la Universidad Nacional de San Agustín (UNSA) calcular automáticamente sus notas parciales, ponderadas y finales a partir de la información visualizada en su sistema académico oficial, facilitando el cálculo de la nota requerida para aprobar cada curso y la generación de un resumen académico personal.

---

## 3. Información que se Procesa
Para cumplir con su finalidad exclusiva, la extensión procesa los siguientes datos únicamente cuando el estudiante se encuentra navegando en el módulo de notas parciales del sistema académico:

1. **Datos de Calificaciones:**
   - Nombre de las asignaturas / cursos inscritos.
   - Tipos de evaluación (Evaluaciones Continuas y Exámenes Parciales).
   - Notas obtenidas, porcentajes de peso ponderado y registro de ausencias.

2. **Datos Académicos del Estudiante:**
   - Código Universitario de Identificación (CUI).
   - Nombre y apellidos del estudiante.
   - Escuela Profesional / Carrera y Periodo Académico actual.
   *Nota: Estos datos se leen exclusivamente para personalizar la vista de resumen y el encabezado del reporte en formato PDF que el usuario puede generar voluntariamente.*

---

## 4. Almacenamiento Local y Ausencia de Servidores Externos
- **Procesamiento 100% Local:** Todos los cálculos, conversiones y formateos se ejecutan localmente en el navegador web del usuario.
- **Sin Transmisión de Datos:** La extensión **NO recopila, transmite, vende ni comparte** ningún tipo de dato personal, académico o de navegación con servidores externos, servicios en la nube ni bases de datos de terceros.
- **Sin Rastreos ni Analíticas:** No se emplean servicios de analítica externa (como Google Analytics), scripts de telemetría, redes publicitarias ni cookies de seguimiento.

---

## 5. Justificación de los Permisos del Navegador
La extensión únicamente solicita los permisos estrictamente necesarios para su funcionamiento:

| Permiso | Justificación Técnica |
| :--- | :--- |
| **`activeTab`** | Permite acceder y leer temporalmente el contenido de la pestaña activa en la que el estudiante está visualizando su tabla de notas parciales. |
| **`storage`** | Utiliza las APIs locales del navegador (`chrome.storage.session` y `chrome.storage.local`) para guardar temporalmente las notas y datos extraídos. Esto permite al usuario interactuar entre las diferentes vistas de la extensión (menú principal, calculadora individual por curso y vista de resumen) sin necesidad de reanalizar la página en cada acción. |
| **Permiso de Host** (`http://extranet.unsa.edu.pe/sisacad/parciales18/*`) | Restringe la inyección del script de contenido (*content script*) única y exclusivamente a la URL oficial del sistema académico donde se muestran las notas. La extensión no puede ejecutarse ni tiene acceso a ninguna otra página web. |

---

## 6. Retención y Eliminación de Datos
- La información almacenada en `chrome.storage.session` se elimina automáticamente cuando el usuario cierra la sesión del navegador.
- La información guardada en `chrome.storage.local` permanece únicamente en el almacenamiento local del navegador del usuario.
- El usuario puede borrar todos los datos en cualquier instante borrando los datos de almacenamiento de la extensión desde la configuración de Chrome (`chrome://extensions`) o desinstalando la extensión.

---

## 7. Declaración de Cumplimiento de Datos de Usuario de Google Chrome
En cumplimiento con la Política de Datos del Usuario de Chrome Web Store:
- **No se venden datos personales:** Los datos de los usuarios nunca se transfieren ni venden a terceros.
- **Uso no relacionado prohibido:** Los datos nunca se transfieren ni utilizan con fines publicitarios, de marketing, evaluación de solvencia crediticia ni para préstamos.
- **Uso limitado (Limited Use):** El uso de la información obtenida a través de las APIs de Chrome cumple con la política de uso limitado de extensiones de Google Chrome.

---

## 8. Modificaciones a la Política
Cualquier actualización o modificación a esta Política de Privacidad se reflejará directamente en este documento.

---

## 9. Contacto y Soporte
Si tienes dudas, consultas o deseas reportar alguna inquietud sobre esta Política de Privacidad o la extensión, puedes comunicarte directamente al correo del desarrollador:
- **Desarrollador:** Alexander VQ
- **Correo electrónico:** [villafuertequispealex@gmail.com](mailto:villafuertequispealex@gmail.com)
