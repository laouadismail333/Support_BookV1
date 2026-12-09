const Stats = require('../models/statsModel');

// GET /api/stats?from=2026-01-01&to=2026-12-31&scope=mine|team
exports.dashboard = async (req, res) => {
  const { from, to, scope } = req.query;
  res.json(await Stats.dashboard({
    from, to,
    userId: scope === 'mine' ? req.user.id : null,
    meId: req.user.id,
  }));
};
