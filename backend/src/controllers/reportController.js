const ExcelJS = require('exceljs');
const Report = require('../models/reportModel');
const { AppError } = require('../utils/AppError');

const TYPE_LABEL = { Intervention: 'Intervention', Support: 'Support', Developpement: 'Développement' };
const isDate = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v || '');
const fr = (iso) => (iso ? iso.split('-').reverse().join('/') : '');

function params(q) {
  if (!isDate(q.from) || !isDate(q.to)) throw new AppError(400, 'Période requise : from et to au format AAAA-MM-JJ');
  if (q.to < q.from) throw new AppError(400, 'La date de fin doit être après la date de début');
  return { from: q.from, to: q.to, clientId: q.clientId, userId: q.userId, type: q.type };
}

// GET /api/reports/activite?from=&to=&clientId=&userId=&type=
exports.activite = async (req, res) => {
  res.json(await Report.activite(params(req.query)));
};

// GET /api/reports/activite.xlsx?…  → classeur Excel (Détail + Synthèse)
exports.activiteXlsx = async (req, res) => {
  const p = params(req.query);
  const data = await Report.activite(p);
  const titre = `Rapport d'activité du ${fr(p.from)} au ${fr(p.to)}`;

  const wb = new ExcelJS.Workbook();
  wb.creator = 'SupportBook';
  const head = { font: { bold: true, color: { argb: 'FFFFFFFF' } }, fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E63D6' } } };

  // ---- Feuille 1 : détail
  const ws = wb.addWorksheet('Détail', { views: [{ state: 'frozen', ySplit: 3 }] });
  ws.columns = [
    { key: 'dateDebut', width: 12 }, { key: 'dateFin', width: 12 }, { key: 'type', width: 15 },
    { key: 'client', width: 20 }, { key: 'consultant', width: 20 }, { key: 'objet', width: 60 },
    { key: 'contact', width: 18 }, { key: 'statut', width: 12 }, { key: 'jours', width: 8 }, { key: 'heures', width: 9 },
  ];
  ws.mergeCells('A1:J1');
  ws.getCell('A1').value = titre;
  ws.getCell('A1').font = { bold: true, size: 14 };
  const hdr = ws.getRow(3);
  hdr.values = ['Date', 'Date fin', 'Type', 'Client', 'Consultant', 'Objet', 'Contact', 'Statut', 'Jours', 'Heures'];
  hdr.eachCell((c) => Object.assign(c, head));

  data.lignes.forEach((l) => {
    const row = ws.addRow({
      ...l,
      dateDebut: fr(l.dateDebut), dateFin: fr(l.dateFin), type: TYPE_LABEL[l.type] || l.type,
      jours: Number(l.jours), heures: l.heures === null ? null : Number(l.heures),
    });
    row.getCell('objet').alignment = { wrapText: true, vertical: 'top' };
  });

  const first = 4;
  const last = ws.lastRow.number;
  const tot = ws.addRow({ objet: `Total (${data.totaux.lignes} lignes)` });
  if (data.lignes.length) {
    tot.getCell('jours').value = { formula: `SUM(I${first}:I${last})`, result: data.totaux.jours };
    tot.getCell('heures').value = { formula: `SUM(J${first}:J${last})`, result: data.totaux.heures };
  }
  tot.font = { bold: true };
  ws.autoFilter = { from: 'A3', to: 'J3' };

  // ---- Feuille 2 : synthèse
  const sy = wb.addWorksheet('Synthèse');
  sy.columns = [{ width: 28 }, { width: 12 }, { width: 10 }, { width: 10 }];
  sy.getCell('A1').value = titre;
  sy.getCell('A1').font = { bold: true, size: 14 };
  const block = (title, rows, key, label = (x) => x) => {
    sy.addRow([]);
    const h = sy.addRow([title, 'Dossiers', 'Jours', 'Heures']);
    h.eachCell((c) => Object.assign(c, head));
    rows.forEach((x) => sy.addRow([label(x[key]), x.nb, Number(x.jours), Number(x.heures)]));
  };
  block('Par client', data.parClient, 'client');
  block('Par type', data.parType, 'type', (t) => TYPE_LABEL[t] || t);
  block('Par consultant', data.parConsultant, 'consultant');

  const nom = `rapport-activite_${p.from}_${p.to}.xlsx`;
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', `attachment; filename="${nom}"`);
  await wb.xlsx.write(res);
  res.end();
};
