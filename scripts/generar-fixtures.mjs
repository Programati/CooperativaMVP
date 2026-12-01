import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";

const DIR_FIXTURES = path.resolve(process.cwd(), "fixtures");
const MAX_PDF_BYTES = 10 * 1024 * 1024;
const DOC_RE = /^\d{8,11}$/;
const PERIODO_RE = /^(\d{4})-(0[1-9]|1[0-2])$/;
const SOCIO_RE = /^S-\d{4}$/;
const MONTO_MIN = 9000;
const MONTO_MAX = 14000;
const ANIO = 2026;
const MESES = [1, 2, 3, 4, 5];

const arg = process.argv[2];
const cantidadSocios = arg === undefined ? 1 : Number(arg);
if (
  !Number.isInteger(cantidadSocios) ||
  cantidadSocios < 1 ||
  cantidadSocios > 999
) {
  console.error(
    "Uso: node scripts/generar-fixtures.mjs [cantidad de socios 1-999]",
  );
  process.exit(1);
}

function escaparPdf(texto) {
  return texto.replace(/[\\()]/g, (c) => "\\" + c);
}

function linea(fuente, tamano, x, y, texto) {
  return `BT /${fuente} ${tamano} Tf ${x} ${y} Td (${escaparPdf(texto)}) Tj ET`;
}

function contenidoFactura(r) {
  return [
    linea("F2", 24, 50, 780, "CooperativaMVP"),
    linea(
      "F1",
      11,
      50,
      762,
      "Comprobante de facturación de prueba para validaciones y tests.",
    ),
    "0.5 w 50 748 m 545 748 l S",
    linea("F1", 14, 50, 710, `Socio N°: ${r.numeroSocio}`),
    linea("F1", 14, 50, 686, `Documento: ${r.documentoSocio}`),
    linea("F1", 14, 50, 662, `Factura: ${r.facturaNumero}`),
    linea("F1", 14, 50, 638, `Periodo: ${r.periodo}`),
    linea("F2", 14, 50, 614, `Monto: $ ${r.monto.toFixed(2)}`),
  ].join("\n");
}

function construirPdf(contenido) {
  const objetos = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> >>",
    `<< /Length ${Buffer.byteLength(contenido, "latin1")} >>\nstream\n${contenido}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>",
  ];

  let pdf = "%PDF-1.4\n%\u00e2\u00e3\u00cf\u00d3\n";
  const offsets = [];
  objetos.forEach((obj, i) => {
    offsets.push(Buffer.byteLength(pdf, "latin1"));
    pdf += `${i + 1} 0 obj\n${obj}\nendobj\n`;
  });

  const xrefPos = Buffer.byteLength(pdf, "latin1");
  pdf += `xref\n0 ${objetos.length + 1}\n0000000000 65535 f \n`;
  for (const off of offsets) {
    pdf += `${String(off).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objetos.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`;

  return Buffer.from(pdf, "latin1");
}

function validarRegistro(r) {
  const errores = [];
  if (typeof r.numeroSocio !== "string" || !SOCIO_RE.test(r.numeroSocio)) {
    errores.push("numeroSocio debe tener formato S-0000");
  }
  if (typeof r.documentoSocio !== "string" || !DOC_RE.test(r.documentoSocio)) {
    errores.push("documentoSocio debe tener entre 8 y 11 dígitos");
  }
  if (
    typeof r.facturaNumero !== "string" ||
    r.facturaNumero.length < 1 ||
    r.facturaNumero.length > 50
  ) {
    errores.push("facturaNumero debe tener entre 1 y 50 caracteres");
  }
  if (typeof r.periodo !== "string" || !PERIODO_RE.test(r.periodo)) {
    errores.push("periodo debe tener formato YYYY-MM");
  }
  if (
    typeof r.monto !== "number" ||
    !Number.isFinite(r.monto) ||
    r.monto < MONTO_MIN ||
    r.monto > MONTO_MAX
  ) {
    errores.push("monto debe estar entre 9000 y 14000");
  }
  return errores;
}

async function validarPdf(ruta) {
  const info = await stat(ruta).catch(() => null);
  if (!info?.isFile()) return ["el archivo no existe"];

  const errores = [];
  if (!ruta.toLowerCase().endsWith(".pdf")) {
    errores.push("la extensión debe ser .pdf");
  }
  if (info.size === 0 || info.size > MAX_PDF_BYTES) {
    errores.push(`tamaño inválido (${info.size} bytes, máximo 10 MiB)`);
  }
  const cabecera = (await readFile(ruta)).subarray(0, 5).toString("latin1");
  if (cabecera !== "%PDF-") {
    errores.push("la firma no es %PDF-");
  }
  return errores;
}

await mkdir(DIR_FIXTURES, { recursive: true });

const registros = [];
for (let s = 1; s <= cantidadSocios; s++) {
  const socio = String(s).padStart(4, "0");

  for (const mes of MESES) {
    const mm = String(mes).padStart(2, "0");
    const nombre = `factura-prueba-${socio}-${mm}.pdf`;
    const monto =
      Math.round((MONTO_MIN + Math.random() * (MONTO_MAX - MONTO_MIN)) * 100) /
      100;

    const registro = {
      numeroSocio: `S-${socio}`,
      documentoSocio: "38784197",
      facturaNumero: `TEST-${ANIO}-${socio}-${mm}`,
      periodo: `${ANIO}-${mm}`,
      monto,
      pdfPath: `./fixtures/${nombre}`,
    };

    await writeFile(
      path.join(DIR_FIXTURES, nombre),
      construirPdf(contenidoFactura(registro)),
    );
    registros.push(registro);
  }
}

let hayErrores = false;
for (const r of registros) {
  const errores = [
    ...validarRegistro(r),
    ...(await validarPdf(path.resolve(r.pdfPath))),
  ];
  if (errores.length > 0) {
    hayErrores = true;
    console.error(`${r.facturaNumero}: ${errores.join("; ")}`);
  } else {
    console.log(
      `OK ${r.facturaNumero} | ${r.numeroSocio} | ${r.periodo}-01 | $ ${r.monto.toFixed(2)}`,
    );
  }
}

if (hayErrores) {
  console.error("No se escribió el JSON por errores de validación.");
  process.exit(1);
}

await writeFile(
  path.join(DIR_FIXTURES, "factura-prueba.json"),
  JSON.stringify(registros, null, 2) + "\n",
);
console.log(
  `JSON escrito en fixtures/factura-prueba.json (${registros.length} registros)`,
);

// EJECUCION
// # 5 facturas para S-0001
// node scripts/generar-fixtures.mjs

// # 5 facturas para cada socio de S-0001 a S-0005 (25 en total)
// node scripts/generar-fixtures.mjs 5
