const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const bodyParser = require('body-parser');
const jwt = require('jsonwebtoken');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
require('dotenv').config();
const http = require('http');
const socketIo = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
    cors: {
        origin: ['http://localhost:3000', 'http://localhost:3001'],
        methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
        credentials: true
    }
});

const PORT = process.env.PORT || 4000;
const JWT_SECRET = process.env.JWT_SECRET;

// Rate limiting
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 5
});

// Middleware
app.use(cors({
    origin: ['http://localhost:3000', 'http://localhost:3001'],
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    exposedHeaders: ['Authorization']
}));

app.use(express.json());
app.options('*', cors());

// MongoDB connection with retry logic
const connectDB = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI, {
            useNewUrlParser: true,
            useUnifiedTopology: true
        });
        console.log('Connected to MongoDB');
    } catch (err) {
        console.error('MongoDB connection error:', err);
        setTimeout(connectDB, 5000);
    }
};
connectDB();

// Socket.IO Connection
io.on('connection', (socket) => {
    console.log('New client connected');
    
    socket.on('join', (userId) => {
        socket.join(userId);
        console.log(`User ${userId} joined their room`);
    });

    socket.on('disconnect', () => {
        console.log('Client disconnected');
    });
});

// Schemas
const userSchema = new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    designation: { type: String, required: true },
    company: { type: String, required: true },
    industry: { type: String, required: true },
    phone: { type: String, required: true },
    address: { type: String, required: true },
    registrationDate: { type: Date, default: Date.now },
    carbonCredits: { type: Number, default: 0 }
});

const transactionSchema = new mongoose.Schema({
    seller: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    buyer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    credits: { type: Number, required: true },
    price: { type: Number, required: true },
    status: { 
        type: String, 
        enum: ['pending', 'accepted', 'completed', 'cancelled'],
        default: 'pending'
    },
    transactionDate: { type: Date, default: Date.now },
    lastUpdated: { type: Date, default: Date.now }
});

const sellerSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    companyName: { type: String, required: true },
    emissionsAvailable: { type: Number, required: true },
    dueDate: { type: Date, required: true },
    price: { type: Number, required: true },
    industry: { type: String, required: true }
});

const contactSchema = new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, required: true },
    message: { type: String, required: true },
    submittedAt: { type: Date, default: Date.now }
});

// Models
const User = mongoose.model('User', userSchema);
const Transaction = mongoose.model('Transaction', transactionSchema);
const Seller = mongoose.model('Seller', sellerSchema);
const Contact = mongoose.model('Contact', contactSchema);

// Authentication Middleware
const authenticateToken = (req, res, next) => {
    try {
        const token = req.headers.authorization?.split(' ')[1];
        if (!token) {
            return res.status(401).json({ error: 'No token provided' });
        }

        const decoded = jwt.verify(token, JWT_SECRET);
        req.user = decoded;
        next();
    } catch (error) {
        return res.status(403).json({ error: 'Invalid or expired token' });
    }
};

// Authentication Routes
app.post('/signup', authLimiter, async (req, res) => {
    const { name, designation, company, industry, email, phone, password, address } = req.body;

    try {
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(400).json({ error: 'User already exists' });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const newUser = new User({
            name, designation, company, industry,
            email, phone, password: hashedPassword, address
        });

        await newUser.save();
        res.status(201).json({ message: 'User created successfully' });
    } catch (error) {
        console.error('Error during signup:', error);
        res.status(500).json({ 
            error: 'Server error. Please try again later.',
            details: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});

app.post('/login', authLimiter, async (req, res) => {
    const { email, password } = req.body;

    try {
        const user = await User.findOne({ email });
        if (!user) {
            return res.status(400).json({ error: 'Invalid email or password' });
        }

        const isPasswordValid = await bcrypt.compare(password, user.password);
        if (!isPasswordValid) {
            return res.status(400).json({ error: 'Invalid email or password' });
        }

        const token = jwt.sign({ userId: user._id }, JWT_SECRET, { expiresIn: '24h' });
        res.json({ 
            message: 'Login successful',
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                company: user.company
            }
        });
    } catch (error) {
        console.error('Error during login:', error);
        res.status(500).json({ error: 'Server error. Please try again later.' });
    }
});

// Transaction Routes
// Create transaction route
app.post('/transactions', authenticateToken, async (req, res) => {
    const { sellerId, credits, price } = req.body;
    
    try {
        // Validate transaction data
        if (!sellerId || !credits || !price || credits <= 0 || price <= 0) {
            return res.status(400).json({ error: 'Invalid transaction details' });
        }
        
        // Check if seller exists and has enough credits
        const seller = await Seller.findOne({ 
            userId: sellerId, 
            emissionsAvailable: { $gte: credits } 
        });
        
        if (!seller) {
            return res.status(400).json({ error: 'Seller does not have enough credits available' });
        }
        
        // Create new transaction
        const newTransaction = new Transaction({
            buyer: req.user.userId,
            seller: sellerId,
            credits: credits,
            price: price,
            totalAmount: credits * price,
            status: 'pending',
            transactionDate: new Date()
        });
        
        await newTransaction.save();
        
        // Update seller's available credits
        seller.emissionsAvailable -= credits;
        await seller.save();
        
        // Notify seller about new transaction
        io.to(sellerId).emit('newTransaction', {
            message: 'New transaction request',
            transaction: newTransaction
        });

        res.status(201).json({ 
            message: 'Transaction created successfully',
            transaction: newTransaction 
        });
    } catch (error) {
        console.error('Error creating transaction:', error);
        res.status(500).json({ error: 'Failed to create transaction' });
    }
});

// Update transaction status route
app.put('/transactions/:transactionId/status', authenticateToken, async (req, res) => {
    try {
        const { status } = req.body;
        const { transactionId } = req.params;
        
        if (!['pending', 'accepted', 'completed', 'rejected'].includes(status)) {
            return res.status(400).json({ error: 'Invalid status' });
        }
        
        const transaction = await Transaction.findById(transactionId)
            .populate('seller', 'name company')
            .populate('buyer', 'name company');
            
        if (!transaction) {
            return res.status(404).json({ error: 'Transaction not found' });
        }
        
        // Verify user is authorized to update this transaction
        if (transaction.seller._id.toString() !== req.user.userId && 
            transaction.buyer._id.toString() !== req.user.userId) {
            return res.status(403).json({ error: 'Unauthorized to update this transaction' });
        }
        
        // Update transaction status
        transaction.status = status;
        transaction.lastUpdated = Date.now();
        await transaction.save();
        
        // If transaction is completed, transfer credits to buyer
        if (status === 'completed') {
            await User.findByIdAndUpdate(
                transaction.buyer._id,
                { $inc: { carbonCredits: transaction.credits }}
            );
        }
        
        // Send notifications to both parties
        io.to(transaction.seller._id.toString()).emit('transactionUpdate', {
            message: `Transaction ${status}`,
            transaction: transaction
        });
        
        io.to(transaction.buyer._id.toString()).emit('transactionUpdate', {
            message: `Transaction ${status}`,
            transaction: transaction
        });

        res.json({
            message: `Transaction ${status} successfully`,
            transaction: transaction
        });
    } catch (error) {
        console.error('Error updating transaction status:', error);
        res.status(500).json({ error: 'Failed to update transaction status' });
    }
});

app.get('/transactions', authenticateToken, async (req, res) => {
    try {
        const transactions = await Transaction.find({
            $or: [
                { seller: req.user.userId },
                { buyer: req.user.userId }
            ]
        })
        .populate('seller', 'name company')
        .populate('buyer', 'name company')
        .sort({ transactionDate: -1 });

        res.json(transactions);
    } catch (error) {
        console.error('Error fetching transactions:', error);
        res.status(500).json({ error: 'Failed to fetch transactions' });
    }
});

// Market Routes
app.get('/market-stats', authenticateToken, async (req, res) => {
    try {
        const stats = await Transaction.aggregate([
            { $match: { status: 'completed' } },
            {
                $group: {
                    _id: null,
                    totalTransactions: { $sum: 1 },
                    totalCredits: { $sum: '$credits' },
                    averagePrice: { $avg: '$price' },
                    totalValue: { $sum: { $multiply: ['$credits', '$price'] } }
                }
            }
        ]);

        res.json(stats[0] || {
            totalTransactions: 0,
            totalCredits: 0,
            averagePrice: 0,
            totalValue: 0
        });
    } catch (error) {
        console.error('Error fetching market stats:', error);
        res.status(500).json({ error: 'Failed to fetch market statistics' });
    }
});

// Seller Routes
app.post('/sellers', authenticateToken, async (req, res) => {
    const { companyName, emissionsAvailable, dueDate, price, industry } = req.body;

    try {
        const newSeller = new Seller({
            userId: req.user.userId,
            companyName,
            emissionsAvailable,
            dueDate,
            price,
            industry
        });

        await newSeller.save();
        
        io.emit('newListing', newSeller);
        
        res.status(201).json({ 
            message: 'Seller listing created successfully',
            seller: newSeller 
        });
    } catch (error) {
        console.error('Error creating seller listing:', error);
        res.status(500).json({ error: 'Failed to create seller listing' });
    }
});

app.get('/sellers', authenticateToken, async (req, res) => {
    try {
        console.log('Fetching sellers...');
        const sellers = await Seller.find({ emissionsAvailable: { $gt: 0 } })
            .populate('userId', 'name company industry');
        
        console.log('Found sellers:', sellers);
        res.json(sellers);
    } catch (error) {
        console.error('Error fetching sellers:', error);
        res.status(500).json({ error: 'Failed to fetch sellers' });
    }
});

// Profile Routes
app.get('/profile', authenticateToken, async (req, res) => {
    try {
        const user = await User.findById(req.user.userId);
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }
        res.json(user);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch profile' });
    }
});

app.put('/profile', authenticateToken, async (req, res) => {
    try {
        const updates = req.body;
        delete updates.password;
        
        const user = await User.findByIdAndUpdate(
            req.user.userId,
            updates,
            { new: true }
        );
        
        res.json(user);
    } catch (error) {
        res.status(500).json({ error: 'Failed to update profile' });
    }
});

// Contact Route
app.post('/contact', async (req, res) => {
    try {
        const newContact = new Contact(req.body);
        await newContact.save();
        res.status(201).json({ message: 'Message sent successfully' });
    } catch (error) {
        res.status(500).json({ error: 'Failed to send message' });
    }
});

// Add transaction status update route
app.put('/transactions/:transactionId/status', authenticateToken, async (req, res) => {
    try {
        const { status } = req.body;
        const transaction = await Transaction.findByIdAndUpdate(
            req.params.transactionId,
            { 
                status,
                lastUpdated: Date.now()
            },
            { new: true }
        ).populate('seller buyer');

        if (status === 'completed') {
            await User.findByIdAndUpdate(
                transaction.buyer._id,
                { $inc: { carbonCredits: transaction.credits }}
            );
        }

        io.to(transaction.seller._id.toString()).emit('transactionUpdate', transaction);
        io.to(transaction.buyer._id.toString()).emit('transactionUpdate', transaction);

        res.json(transaction);
    } catch (error) {
        res.status(500).json({ error: 'Failed to update transaction status' });
    }
});

// Market Routes
app.get('/market-stats/price-history', authenticateToken, async (req, res) => {
    try {
        const history = await Transaction.aggregate([
            { $match: { status: 'completed' }},
            {
                $group: {
                    _id: {
                        $dateToString: { 
                            format: "%Y-%m-%d", 
                            date: "$transactionDate" 
                        }
                    },
                    averagePrice: { $avg: "$price" },
                    totalVolume: { $sum: "$credits" }
                }
            },
            { $sort: { "_id": 1 }}
        ]);
        
        res.json(history);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch price history' });
    }
});

// Seller Routes
app.post('/sellers', authenticateToken, async (req, res) => {
    const { companyName, emissionsAvailable, dueDate, price, industry } = req.body;

    try {
        const newSeller = new Seller({
            userId: req.user.userId,
            companyName,
            emissionsAvailable,
            dueDate,
            price,
            industry
        });

        await newSeller.save();
        
        io.emit('newListing', newSeller);
        
        res.status(201).json({ 
            message: 'Seller listing created successfully',
            seller: newSeller 
        });
    } catch (error) {
        console.error('Error creating seller listing:', error);
        res.status(500).json({ error: 'Failed to create seller listing' });
    }
});

app.get('/sellers', authenticateToken, async (req, res) => {
    try {
        const sellers = await Seller.find({ emissionsAvailable: { $gt: 0 } })
            .populate('userId', 'name company industry');
        
        res.json(sellers);
    } catch (error) {
        console.error('Error fetching sellers:', error);
        res.status(500).json({ error: 'Failed to fetch sellers' });
    }
});

// Profile Routes
app.get('/profile', authenticateToken, async (req, res) => {
    try {
        const user = await User.findById(req.user.userId);
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }
        res.json(user);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch profile' });
    }
});

app.put('/profile', authenticateToken, async (req, res) => {
    try {
        const updates = req.body;
        delete updates.password;
        
        const user = await User.findByIdAndUpdate(
            req.user.userId,
            updates,
            { new: true }
        );
        
        res.json(user);
    } catch (error) {
        res.status(500).json({ error: 'Failed to update profile' });
    }
});

// Add this after the existing profile routes (around line 450)

// Get user by ID
app.get('/users/:userId', authenticateToken, async (req, res) => {
    try {
        const { userId } = req.params;
        
        // Verify the requesting user has permission to access this profile
        if (req.user.userId !== userId) {
            return res.status(403).json({ error: 'Unauthorized access to user profile' });
        }
        
        const user = await User.findById(userId).select('-password');
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }
        
        res.json(user);
    } catch (error) {
        console.error('Error fetching user:', error);
        res.status(500).json({ error: 'Failed to fetch user profile' });
    }
});

// Update user by ID
app.put('/users/:userId', authenticateToken, async (req, res) => {
    try {
        const { userId } = req.params;
        
        // Verify the requesting user has permission to update this profile
        if (req.user.userId !== userId) {
            return res.status(403).json({ error: 'Unauthorized access to update user profile' });
        }
        
        const updates = req.body;
        delete updates.password; // Don't allow password updates through this endpoint
        
        const user = await User.findByIdAndUpdate(
            userId,
            updates,
            { new: true }
        ).select('-password');
        
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }
        
        res.json(user);
    } catch (error) {
        console.error('Error updating user:', error);
        res.status(500).json({ error: 'Failed to update user profile' });
    }
});

// Delete user by ID
app.delete('/users/:userId', authenticateToken, async (req, res) => {
    try {
        const { userId } = req.params;
        
        // Verify the requesting user has permission to delete this profile
        if (req.user.userId !== userId) {
            return res.status(403).json({ error: 'Unauthorized access to delete user profile' });
        }
        
        const user = await User.findByIdAndDelete(userId);
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }
        
        // Also delete related data (transactions, seller listings, etc.)
        await Transaction.deleteMany({ 
            $or: [{ seller: userId }, { buyer: userId }] 
        });
        await Seller.deleteMany({ userId });
        
        res.json({ message: 'User account deleted successfully' });
    } catch (error) {
        console.error('Error deleting user:', error);
        res.status(500).json({ error: 'Failed to delete user account' });
    }
});

// Contact Route
app.post('/contact', async (req, res) => {
    try {
        const newContact = new Contact(req.body);
        await newContact.save();
        res.status(201).json({ message: 'Message sent successfully' });
    } catch (error) {
        res.status(500).json({ error: 'Failed to send message' });
    }
});

// Enhanced error handling middleware
app.use((err, req, res, next) => {
    console.error(err.stack);
    
    if (err.name === 'ValidationError') {
        return res.status(400).json({
            error: 'Validation Error',
            details: Object.values(err.errors).map(e => e.message)
        });
    }
    
    if (err.name === 'JsonWebTokenError') {
        return res.status(401).json({
            error: 'Invalid token',
            message: 'Please login again'
        });
    }
    
    res.status(500).json({
        error: 'Internal Server Error',
        message: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong'
    });
});

// Start server
server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});

// Add these routes for transactions

// Get transactions for a user (both as buyer and seller)
app.get('/transactions/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    
    // Verify token
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    
    const decoded = jwt.verify(token, JWT_SECRET);
    if (decoded.userId !== userId) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    
    // Find transactions where user is either buyer or seller
    const transactions = await Transaction.find({
      $or: [{ buyer: userId }, { seller: userId }]
    })
    .populate('buyer', 'name company')
    .populate('seller', 'name company')
    .sort({ createdAt: -1 });
    
    res.json(transactions);
  } catch (error) {
    console.error('Error fetching transactions:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Accept a transaction
app.put('/transactions/:transactionId/accept', async (req, res) => {
  try {
    const { transactionId } = req.params;
    
    // Verify token
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    
    const decoded = jwt.verify(token, JWT_SECRET);
    
    // Find the transaction
    const transaction = await Transaction.findById(transactionId);
    if (!transaction) {
      return res.status(404).json({ error: 'Transaction not found' });
    }
    
    // Verify the user is the seller
    if (transaction.seller.toString() !== decoded.userId) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    
    // Update transaction status
    transaction.status = 'accepted';
    await transaction.save();
    
    // Notify the buyer
    io.to(transaction.buyer.toString()).emit('transaction-accepted', {
      transactionId,
      message: 'Your purchase has been accepted'
    });
    
    res.json(transaction);
  } catch (error) {
    console.error('Error accepting transaction:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// DELETE THESE LINES:
// const transactionSchema = new mongoose.Schema({
//   buyer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
//   seller: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
//   credits: { type: Number, required: true },
//   price: { type: Number, required: true },
//   totalAmount: { type: Number, required: true },
//   status: { 
//     type: String, 
//     enum: ['pending', 'accepted', 'completed', 'cancelled'],
//     default: 'pending'
//   },
//   createdAt: { type: Date, default: Date.now }
// });

// const Transaction = mongoose.model('Transaction', transactionSchema);