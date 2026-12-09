const { TYPES, STATUTS, ETATS, CATEGORIES_PLANNING, STATUTS_PLANNING } = require('../utils/constants');

module.exports = {
  client: {
    nom: { type: 'string', required: true, max: 100 },
  },

  intervention: {
    type:      { type: 'string', required: true, enum: TYPES },
    dateDebut: { type: 'date', required: true },
    dateFin:   { type: 'date' },
    client:    { type: 'string', required: true, max: 100 },   // nom du client (créé s'il n'existe pas)
    objet:     { type: 'string', required: true, max: 500 },
    contact:   { type: 'string', max: 100 },
    statut:    { type: 'string', enum: STATUTS, default: 'En attente' },
    jours:     { type: 'number', min: 0, default: 1 },
    heures:    { type: 'number', min: 0 },
  },

  statut: {
    statut: { type: 'string', required: true, enum: STATUTS },
  },

  solution: {
    probleme: { type: 'string' },
    solution: { type: 'string', required: true },
    tags:     { type: 'string', max: 200 },
  },

  competence: {
    domaine:     { type: 'string', required: true, max: 100 },
    sujet:       { type: 'string', required: true, max: 400 },
    etat:        { type: 'string', enum: ETATS, default: 'À voir' },
    commentaire: { type: 'string' },
  },

  etat: {
    etat: { type: 'string', required: true, enum: ETATS },
  },

  seance: {
    dateSeance:  { type: 'date', required: true },
    sujet:       { type: 'string', required: true, max: 400 },
    categorie:   { type: 'string', max: 100, default: 'Formation / Interne' },
    formateur:   { type: 'string', required: true, max: 100 },
    dureeHeures: { type: 'number', min: 0 },
    details:     { type: 'string' },
  },

  planning: {
    titre:          { type: 'string', required: true, max: 200 },
    debut:          { type: 'datetime', required: true },
    fin:            { type: 'datetime', required: true },
    journeeEntiere: { type: 'bool', default: false },
    categorie:      { type: 'string', enum: CATEGORIES_PLANNING, default: 'Intervention' },
    client:         { type: 'string', max: 100 },
    statut:         { type: 'string', enum: STATUTS_PLANNING, default: 'Planifié' },
    notes:          { type: 'string' },
  },

  planningMove: {
    debut:          { type: 'datetime', required: true },
    fin:            { type: 'datetime', required: true },
    journeeEntiere: { type: 'bool', default: false },
  },

  planningStatut: {
    statut: { type: 'string', required: true, enum: STATUTS_PLANNING },
  },

  // ----- Authentification / utilisateurs -----
  login: {
    login:    { type: 'string', required: true, max: 50 },
    password: { type: 'string', required: true, max: 100 },
  },
  changePassword: {
    ancien:  { type: 'string', required: true, max: 100 },
    nouveau: { type: 'string', required: true, min: 6, max: 100 },
  },
  userCreate: {
    nom:      { type: 'string', required: true, max: 100 },
    login:    { type: 'string', required: true, max: 50 },
    password: { type: 'string', required: true, min: 6, max: 100 },
    role:     { type: 'string', enum: ['admin', 'consultant'], default: 'consultant' },
  },
  userUpdate: {
    nom:   { type: 'string', required: true, max: 100 },
    login: { type: 'string', required: true, max: 50 },
    role:  { type: 'string', required: true, enum: ['admin', 'consultant'] },
    actif: { type: 'bool', default: true },
  },
  userPassword: {
    password: { type: 'string', required: true, min: 6, max: 100 },
  },

  // ----- Fiche technique client -----
  fiche: {
    versionSage:  { type: 'string', max: 100 },
    modules:      { type: 'string', max: 300 },
    serveur:      { type: 'string', max: 100 },
    instanceSQL:  { type: 'string', max: 100 },
    basesDonnees: { type: 'string', max: 500 },
    licence:      { type: 'string', max: 300 },
    accesType:    { type: 'string', max: 50 },
    accesDetails: { type: 'string', max: 500 },
    notes:        { type: 'string' },
  },
  contact: {
    nom:       { type: 'string', required: true, max: 100 },
    fonction:  { type: 'string', max: 100 },
    telephone: { type: 'string', max: 50 },
    email:     { type: 'string', max: 150 },
    notes:     { type: 'string', max: 300 },
  },

  // ----- Chronomètre -----
  timerStart: {
    interventionId: { type: 'int', min: 1 },
    planningId:     { type: 'int', min: 1 },
  },

  planFormation: {
    formateur:   { type: 'string', required: true, max: 100 },
    consultant:  { type: 'string', required: true, max: 100 },
    responsable: { type: 'string', max: 100 },
  },
};
