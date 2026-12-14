# mcp-copy-audit

![LTR Digital Solutions — mcp-copy-audit](assets/header.svg)

[English](README.md)

Un texto comercial no solo necesita sonar mejor. Necesita una tarea clara, un lector reconocible, afirmaciones creíbles y condiciones que sobrevivan a la reescritura.

Copy Audit es un servidor MCP STDIO local para ese trabajo. Mide textos en español, localiza evidencias, recupera principios con procedencia y aplica rúbricas según formato y objetivo. El modelo del cliente MCP hace la evaluación semántica y la reescritura. El servidor no llama a proveedores de IA.

**Estado:** implementación orientada a `1.0.0`. La etiqueta pública `v1.0.0` no se ha publicado ni verificado con este trabajo. Los comandos siguientes son los previstos para la publicación, no una afirmación de que el tag ya exista. Consulta el [estado de verificación](docs/VERIFICATION.md).

## Qué funciona en local

- Medidas de frases y párrafos en español, legibilidad Flesch–Szigriszt aproximada, repetición y un léxico acotado de estilo y revisión de afirmaciones.
- Hallazgos con evidencia exacta, offsets UTF-16, confianza, gravedad, explicación y principios enlazados. Las mediciones y las heurísticas se distinguen.
- Paquete de conocimiento versionado con 35 resúmenes originales, 18 fuentes públicas, ejemplos y contraejemplos propios y excepciones contextuales. Isra Bravo es la referencia predominante, no una voz que imitar. Hay doce autores complementarios y se declara la fuerza de cada fuente.
- Dieciséis perfiles de rúbrica específicos más `general`, con pesos sensibles al objetivo, estados `insufficient`/`not_applicable`, validación de evidencia y cobertura.
- Comparación de versiones que detecta cifras cambiadas, frases obligatorias ausentes y pérdidas literales de hechos, sin fingir una certificación semántica.

No es una envoltura de prompts: el código cuenta, alinea evidencias, valida esquemas, recupera conocimiento, selecciona rúbricas y normaliza. Tampoco predice conversión, corrige toda la gramática, identifica autoría IA ni genera copia por sí solo.

## Instalación

Requiere **Node.js 22.14+** (recomendado 22/24 LTS), npm y Git en `PATH`. La instalación desde GitHub descarga dependencias y ejecuta el `prepare` de TypeScript; no hace falta clonar ni compilar manualmente. Revisa el origen y no debilites políticas de scripts de tu organización para instalarlo.

Cuando se publique la etiqueta:

```sh
claude mcp add --scope user --transport stdio copy-audit -- npx -y github:ltr-digital-solutions/mcp-copy-audit#v1.0.0
```

```sh
codex mcp add copy-audit -- npx -y github:ltr-digital-solutions/mcp-copy-audit#v1.0.0
```

Para reproducibilidad estricta sustituye el tag por un SHA completo revisado. El servidor trabaja sin conexión una vez instaladas las dependencias; `npx` puede contactar GitHub/npm durante la instalación si no están en caché. Instrucciones completas, plugins, skill y límites de Windows: [instalación](docs/INSTALLATION.md).

## Herramientas

`audit_copy`, `audit_headline`, `audit_email`, `audit_landing_page`, `audit_offer`, `audit_cta`, `detect_ai_patterns`, `analyze_storytelling`, `humanize_copy`, `compare_versions`, `rewrite_strategy`, `knowledge_lookup`, `evaluate_copy` y `compare_rubrics`. Recursos: `copy-audit://methodology` y `copy-audit://knowledge`. Prompt: `copy-audit`.

## Ejemplo reproducible

```json
{
  "text": "Ofrecemos soluciones integrales. Solicita una revisión.",
  "context": {
    "format": "email",
    "objective": "lead",
    "audience": "Responsables de talleres pequeños",
    "channel": "email",
    "awareness": "problem",
    "offer": "Revisión documental; condiciones por confirmar",
    "brandTone": "Directo, cercano, sin tacos",
    "constraints": ["No inventar resultados ni garantías"]
  }
}
```

El resultado contiene **seis palabras**, un hallazgo de lenguaje corporativo para `soluciones integrales` en `[10, 31)` y el candidato CTA `Solicita`. El índice mecánico es `null` por muestra demasiado corta. La puntuación semántica también es `null`: el cliente no ha aportado una valoración. El hallazgo no demuestra que falte una oferta concreta; identifica una formulación que hay que revisar.

## Puntuación y límites

Los criterios editoriales exigen contexto y evidencia literal. Los no evaluados no reciben crédito. Una puntuación 80/100 con 20% de cobertura no es una puntuación global de 80. Las hipótesis comerciales se mantienen separadas. Consulta [evaluación](docs/EVALUATION.md).

Sin claves API, servicios de pago, telemetría, llamadas de red, bases de datos ni persistencia de textos en el servidor. **Servidor local no significa modelo local**: el cliente puede enviar el texto a su proveedor. Entradas: texto/Markdown en español `es-ES`, hasta 60.000 unidades UTF-16 por documento. Más información en [seguridad](SECURITY.md), [conocimiento](docs/KNOWLEDGE.md) y [metodología](docs/METHODOLOGY.md).

## Desarrollo

```sh
npm ci
npm run check
npm run test:install
npm audit
npm run benchmark
node examples/audit.mjs
```

[Arquitectura](docs/ARCHITECTURE.md) · [Fuentes](docs/SOURCES.md) · [Contribuir](CONTRIBUTING.md) · [Changelog](CHANGELOG.md)

La licencia MIT cubre código, resúmenes y ejemplos originales. Las obras enlazadas, marcas y bibliotecas del usuario conservan sus derechos. Proyecto independiente de LTR Digital Solutions; no oficial, patrocinado ni avalado por los autores referenciados.
