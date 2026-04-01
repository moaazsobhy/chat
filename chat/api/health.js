module.exports = async function handler(_req, res) {
    res.status(200).json({
        ok: true,
        model: String(process.env.OPENAI_MODEL || 'gpt-4o-mini'),
    });
};
