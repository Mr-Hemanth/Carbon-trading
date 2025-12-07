import React, { useState, useEffect } from 'react';
import { 
    Container, 
    Typography, 
    Paper, 
    List, 
    ListItem, 
    ListItemText, 
    Button, 
    Divider,
    Box,
    Chip,
    CircularProgress,
    Alert
} from '@mui/material';
import { useNotification } from '../../context/NotificationContext';
import io from 'socket.io-client';

const Notifications = () => {
    const [transactions, setTransactions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const { addNotification } = useNotification();
    
    useEffect(() => {
        const fetchTransactions = async () => {
            try {
                const token = localStorage.getItem('token');
                if (!token) {
                    setError("You must be logged in to view notifications");
                    setLoading(false);
                    return;
                }
                
                const response = await fetch('http://localhost:4000/transactions', {
                    headers: {
                        'Authorization': `Bearer ${token}`
                    }
                });
                
                const data = await response.json();
                if (response.ok) {
                    setTransactions(data);
                } else {
                    setError(data.error || 'Failed to fetch transactions');
                    addNotification(data.error || 'Failed to fetch transactions', 'error');
                }
            } catch (error) {
                console.error('Error fetching transactions:', error);
                setError('Network error when fetching transactions');
                addNotification('Failed to fetch transactions', 'error');
            } finally {
                setLoading(false);
            }
        };
        
        fetchTransactions();
        
        // Set up socket connection for real-time updates
        const token = localStorage.getItem('token');
        if (!token) return;
        
        let userId;
        try {
            userId = JSON.parse(atob(token.split('.')[1])).userId;
        } catch (e) {
            console.error('Invalid token format');
            return;
        }
        
        const socket = io('http://localhost:4000', {
            query: { token }
        });
        
        socket.on('connect', () => {
            console.log('Socket connected');
            socket.emit('join', userId);
        });
        
        socket.on('newTransaction', (data) => {
            addNotification('New transaction request received', 'info');
            setTransactions(prev => [data.transaction, ...prev]);
        });
        
        socket.on('transactionUpdate', (data) => {
            addNotification(`Transaction ${data.transaction.status}`, 'info');
            setTransactions(prev => 
                prev.map(t => 
                    t._id === data.transaction._id ? data.transaction : t
                )
            );
        });
        
        return () => {
            socket.disconnect();
        };
    }, [addNotification]);
    
    const handleUpdateStatus = async (transactionId, status) => {
        try {
            const token = localStorage.getItem('token');
            const response = await fetch(`http://localhost:4000/transactions/${transactionId}/status`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ status })
            });
            
            const data = await response.json();
            if (response.ok) {
                addNotification(`Transaction ${status} successfully`, 'success');
                setTransactions(prev => 
                    prev.map(t => 
                        t._id === transactionId ? data.transaction : t
                    )
                );
            } else {
                addNotification(data.error || 'Failed to update transaction', 'error');
            }
        } catch (error) {
            console.error('Error updating transaction:', error);
            addNotification('Failed to update transaction', 'error');
        }
    };
    
    const getStatusColor = (status) => {
        switch(status) {
            case 'pending': return 'warning';
            case 'accepted': return 'info';
            case 'completed': return 'success';
            case 'rejected': return 'error';
            default: return 'default';
        }
    };
    
    if (loading) {
        return (
            <Container sx={{ mt: 4, textAlign: 'center', py: 8 }}>
                <CircularProgress />
            </Container>
        );
    }
    
    if (error) {
        return (
            <Container sx={{ mt: 4, py: 4 }}>
                <Alert severity="error">{error}</Alert>
            </Container>
        );
    }
    
    return (
        <Container maxWidth="md" sx={{ mt: 4, mb: 8 }}>
            <Typography variant="h4" gutterBottom sx={{ mb: 3 }}>
                Transactions & Notifications
            </Typography>
            
            {transactions.length === 0 ? (
                <Paper sx={{ p: 4, textAlign: 'center', borderRadius: 2 }}>
                    <Typography variant="body1">No transactions yet</Typography>
                </Paper>
            ) : (
                <Paper sx={{ borderRadius: 2, overflow: 'hidden' }}>
                    <List>
                        {transactions.map((transaction, index) => {
                            // Safely extract user ID from token
                            let currentUserId;
                            try {
                                const token = localStorage.getItem('token');
                                if (token) {
                                    currentUserId = JSON.parse(atob(token.split('.')[1])).userId;
                                }
                            } catch (e) {
                                console.error('Error parsing token:', e);
                            }
                            
                            const isBuyer = transaction.buyer._id === currentUserId;
                            const isSeller = transaction.seller._id === currentUserId;
                            
                            return (
                                <React.Fragment key={transaction._id}>
                                    {index > 0 && <Divider />}
                                    <ListItem 
                                        alignItems="flex-start"
                                        sx={{ flexDirection: 'column', py: 3, px: 3 }}
                                    >
                                        <Box sx={{ width: '100%', display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                                            <Typography variant="subtitle1" fontWeight="bold">
                                                {isBuyer
                                                    ? `Purchase from ${transaction.seller.company || transaction.seller.name}`
                                                    : `Sale to ${transaction.buyer.company || transaction.buyer.name}`
                                                }
                                            </Typography>
                                            <Chip 
                                                label={transaction.status.toUpperCase()} 
                                                color={getStatusColor(transaction.status)}
                                                size="small"
                                            />
                                        </Box>
                                        
                                        <ListItemText
                                            primary={
                                                <Typography variant="body1">
                                                    {transaction.credits} credits at ${transaction.price}/credit
                                                </Typography>
                                            }
                                            secondary={
                                                <Typography variant="body2" color="text.secondary">
                                                    Total: ${(transaction.credits * transaction.price).toFixed(2)} • 
                                                    {new Date(transaction.transactionDate).toLocaleString()}
                                                </Typography>
                                            }
                                        />
                                        
                                        {/* Show action buttons based on role and status */}
                                        {isSeller && transaction.status === 'pending' && (
                                            <Box sx={{ mt: 2, display: 'flex', gap: 2 }}>
                                                <Button 
                                                    variant="contained" 
                                                    color="primary"
                                                    size="small"
                                                    onClick={() => handleUpdateStatus(transaction._id, 'accepted')}
                                                >
                                                    Accept
                                                </Button>
                                                <Button 
                                                    variant="outlined" 
                                                    color="error"
                                                    size="small"
                                                    onClick={() => handleUpdateStatus(transaction._id, 'rejected')}
                                                >
                                                    Reject
                                                </Button>
                                            </Box>
                                        )}
                                        
                                        {isBuyer && transaction.status === 'accepted' && (
                                            <Box sx={{ mt: 2 }}>
                                                <Button 
                                                    variant="contained" 
                                                    color="success"
                                                    size="small"
                                                    onClick={() => handleUpdateStatus(transaction._id, 'completed')}
                                                >
                                                    Complete Purchase
                                                </Button>
                                            </Box>
                                        )}
                                    </ListItem>
                                </React.Fragment>
                            );
                        })}
                    </List>
                </Paper>
            )}
        </Container>
    );
};

export default Notifications;