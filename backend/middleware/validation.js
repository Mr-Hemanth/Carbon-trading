const validateTransaction = (req, res, next) => {
    const { credits, price } = req.body;
    if (!credits || !price || credits <= 0 || price <= 0) {
        return res.status(400).json({ error: 'Invalid transaction details' });
    }
    next();
};

const validateUser = (req, res, next) => {
    const { name, email, password, company } = req.body;
    if (!name || !email || !password || !company) {
        return res.status(400).json({ error: 'Missing required fields' });
    }
    next();
};

module.exports = { validateTransaction, validateUser };