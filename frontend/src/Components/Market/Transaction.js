import React, { useState } from 'react';
import { 
    Dialog, 
    DialogTitle, 
    DialogContent, 
    DialogActions, 
    Button, 
    TextField, 
    Typography, 
    Box,
    CircularProgress,
    Alert
} from '@mui/material';
import { useNotification } from '../../context/NotificationContext';

const Transaction = ({ open, onClose, seller, onSuccess }) => {
    const [credits, setCredits] = useState(1);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const { addNotification } = useNotification();
    
    const totalPrice = credits * seller?.price || 0;
    
    const handlePurchase = async () => {
        if (!seller) {
            setError('Seller information is missing');
            return;
        }
        
        if (credits <= 0 || credits > seller.emissionsAvailable) {
            setError(`Please enter a valid amount between 1 and ${seller.emissionsAvailable}`);
            return;
        }
        
        setLoading(true);
        setError('');
        
        try {
            const token = localStorage.getItem('token');
            if (!token) {
                setError('You must be logged in to make a purchase');
                setLoading(false);
                return;
            }
            
            const response = await fetch('http://localhost:4000/transactions', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    sellerId: seller.userId._id,
                    credits: credits,
                    price: seller.price
                })
            });
            
            const data = await response.json();
            
            if (response.ok) {
                addNotification('Purchase request sent successfully!', 'success');
                onSuccess && onSuccess();
                onClose();
            } else {
                setError(data.error || 'Failed to process transaction');
                addNotification(data.error || 'Failed to process transaction', 'error');
            }
        } catch (error) {
            console.error('Transaction error:', error);
            setError('Network error. Please try again.');
            addNotification('Failed to process transaction', 'error');
        } finally {
            setLoading(false);
        }
    };
    
    return (
        <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
            <DialogTitle>Purchase Carbon Credits</DialogTitle>
            <DialogContent>
                {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
                
                <Box sx={{ mb: 3 }}>
                    <Typography variant="subtitle1">
                        Seller: {seller?.userId?.company || 'Unknown'}
                    </Typography>
                    <Typography variant="subtitle1">
                        Available Credits: {seller?.emissionsAvailable || 0}
                    </Typography>
                    <Typography variant="subtitle1">
                        Price per Credit: ${seller?.price || 0}
                    </Typography>
                </Box>
                
                <TextField
                    label="Number of Credits"
                    type="number"
                    fullWidth
                    value={credits}
                    onChange={(e) => {
                        const value = parseInt(e.target.value) || 0;
                        setCredits(Math.max(1, Math.min(seller?.emissionsAvailable || 1, value)));
                    }}
                    InputProps={{ 
                        inputProps: { 
                            min: 1, 
                            max: seller?.emissionsAvailable || 1 
                        } 
                    }}
                    sx={{ mb: 3 }}
                />
                
                <Typography variant="h6" align="right">
                    Total: ${totalPrice.toFixed(2)}
                </Typography>
            </DialogContent>
            <DialogActions>
                <Button onClick={onClose} disabled={loading}>
                    Cancel
                </Button>
                <Button 
                    onClick={handlePurchase} 
                    variant="contained" 
                    color="primary"
                    disabled={loading}
                >
                    {loading ? <CircularProgress size={24} /> : 'Purchase'}
                </Button>
            </DialogActions>
        </Dialog>
    );
};

export default Transaction;