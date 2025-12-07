import React, { useState, useEffect, useCallback } from 'react';
import {
    Container,
    Grid,
    Card,
    CardContent,
    Typography,
    Button,
    Box,
    CircularProgress,
    Paper,
    Divider,
    Alert,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    TextField
} from '@mui/material';
import { useNotification } from '../../context/NotificationContext';
import '../../styles/Market.css';

const Market = () => {
    const [sellers, setSellers] = useState([]);
    const [marketStats, setMarketStats] = useState({
        totalTransactions: 0,
        totalCredits: 0,
        averagePrice: 0,
        totalValue: 0
    });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const { addNotification } = useNotification();
    const [selectedSeller, setSelectedSeller] = useState(null);
    const [purchaseDialog, setPurchaseDialog] = useState(false);
    const [purchaseAmount, setPurchaseAmount] = useState('');
    const [purchaseLoading, setPurchaseLoading] = useState(false);
    const [purchaseError, setPurchaseError] = useState('');

    const fetchMarketStats = useCallback(async () => {
        try {
            const token = localStorage.getItem('token');
            if (!token) {
                setError("You must be logged in to view the market");
                setLoading(false);
                return;
            }
            
            const response = await fetch('http://localhost:4000/market-stats', {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });
            const data = await response.json();
            if (response.ok) {
                setMarketStats(data);
            } else {
                console.error('Error fetching market stats:', data.error);
                setMarketStats({
                    totalTransactions: data.totalTransactions || 0,
                    totalCredits: data.totalCredits || 0,
                    averagePrice: data.averagePrice || 0,
                    totalValue: data.totalValue || 0
                });
            }
        } catch (error) {
            console.error('Error fetching market stats:', error);
            addNotification('Failed to fetch market statistics', 'error');
        }
    }, [addNotification]);

    const fetchSellers = useCallback(async () => {
        try {
            const token = localStorage.getItem('token');
            if (!token) {
                addNotification('Please login to view the market', 'error');
                setLoading(false);
                return;
            }

            const response = await fetch('http://localhost:4000/sellers', {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });
            
            const data = await response.json();

            if (response.ok) {
                setSellers(Array.isArray(data) ? data : []);
            } else {
                setError(data.error || 'Failed to load market data');
                addNotification(data.error || 'Failed to load market data', 'error');
            }
        } catch (error) {
            console.error('Error fetching market data:', error);
            setError('Failed to connect to the server');
            addNotification('Failed to connect to the server', 'error');
        } finally {
            setLoading(false);
        }
    }, [addNotification]);

    // Add a refresh function that can be called after transactions
    const refreshMarketData = useCallback(async () => {
        setLoading(true);
        await Promise.all([fetchSellers(), fetchMarketStats()]);
        setLoading(false);
    }, [fetchSellers, fetchMarketStats]);

    useEffect(() => {
        fetchSellers();
        fetchMarketStats();
        
        // Set up event listener for transaction updates from other components
        const handleTransactionUpdate = () => {
            refreshMarketData();
        };
        
        window.addEventListener('transaction-updated', handleTransactionUpdate);
        
        return () => {
            window.removeEventListener('transaction-updated', handleTransactionUpdate);
        };
    }, [fetchSellers, fetchMarketStats, refreshMarketData]);

    const handlePurchase = (seller) => {
        setSelectedSeller(seller);
        setPurchaseDialog(true);
        setPurchaseAmount('');
        setPurchaseError('');
    };

    const handleConfirmPurchase = async () => {
        // Validate purchase amount
        if (!purchaseAmount || isNaN(purchaseAmount) || Number(purchaseAmount) <= 0) {
            setPurchaseError('Please enter a valid amount');
            return;
        }

        if (Number(purchaseAmount) > selectedSeller.emissionsAvailable) {
            setPurchaseError(`Maximum available credits: ${selectedSeller.emissionsAvailable}`);
            return;
        }

        setPurchaseLoading(true);
        setPurchaseError('');

        try {
            const token = localStorage.getItem('token');
            if (!token) {
                setPurchaseError('You must be logged in to make a purchase');
                setPurchaseLoading(false);
                return;
            }
            
            // Fix the sellerId access to handle different data structures
            const sellerId = selectedSeller.userId?._id || selectedSeller.sellerId || selectedSeller._id;
            
            if (!sellerId) {
                setPurchaseError('Invalid seller information');
                setPurchaseLoading(false);
                return;
            }
            
            // First check if the credits are still available (might have changed since page load)
            try {
                const checkResponse = await fetch(`http://localhost:4000/sellers/${sellerId}`, {
                    headers: {
                        'Authorization': `Bearer ${token}`,
                        'Content-Type': 'application/json'
                    }
                });
                
                if (checkResponse.ok) {
                    const sellerData = await checkResponse.json();
                    if (Number(purchaseAmount) > sellerData.emissionsAvailable) {
                        setPurchaseError(`Only ${sellerData.emissionsAvailable} credits currently available. Please refresh and try again.`);
                        setPurchaseLoading(false);
                        return;
                    }
                }
            } catch (error) {
                console.error('Error checking seller availability:', error);
                // Continue with purchase attempt even if check fails
            }
            
            // Log the request payload for debugging
            const requestPayload = {
                sellerId: sellerId,
                credits: Number(purchaseAmount),
                price: selectedSeller.price
            };
            console.log('Transaction request payload:', requestPayload);
            
            const response = await fetch('http://localhost:4000/transactions', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(requestPayload)
            });

            const data = await response.json();
            console.log('Transaction response:', data);
            
            if (response.ok) {
                addNotification('Purchase request sent successfully', 'success');
                
                // Dispatch an event that other components can listen for
                const transactionEvent = new CustomEvent('transaction-created', { 
                    detail: { transaction: data.transaction } 
                });
                window.dispatchEvent(transactionEvent);
                
                await refreshMarketData();
                setPurchaseDialog(false);
                setPurchaseAmount('');
                setSelectedSeller(null);
            } else {
                // Handle specific error cases
                if (data.error && data.error.includes('enough credits')) {
                    setPurchaseError('The seller no longer has enough credits available. Please refresh and try again.');
                    await refreshMarketData();
                } else {
                    setPurchaseError(data.error || 'Failed to complete purchase');
                }
                addNotification(data.error || 'Failed to complete purchase', 'error');
            }
        } catch (error) {
            console.error('Purchase error:', error);
            setPurchaseError('Network error. Please try again.');
            addNotification('Failed to process purchase', 'error');
        } finally {
            setPurchaseLoading(false);
        }
    };

    const handlePurchaseAmountChange = (e) => {
        const value = e.target.value;
        if (value === '' || (!isNaN(value) && Number(value) >= 0)) {
            setPurchaseAmount(value);
            setPurchaseError('');
        }
    };

    if (loading) {
        return (
            <Container sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '50vh' }}>
                <CircularProgress />
            </Container>
        );
    }

    if (error) {
        return (
            <Container sx={{ mt: 4 }}>
                <Alert severity="error">{error}</Alert>
            </Container>
        );
    }

    return (
        <Container maxWidth="lg" className="market-container">
            <Box className="market-header">
                <Typography variant="h4" gutterBottom>
                    Carbon Credits Market
                </Typography>
            </Box>

            <Paper elevation={3} className="market-stats" sx={{ p: 3, mb: 4 }}>
                <Typography variant="h6" gutterBottom>Market Overview</Typography>
                <Grid container spacing={3}>
                    <Grid item xs={12} sm={6} md={3}>
                        <Typography variant="subtitle1">Total Transactions</Typography>
                        <Typography variant="h6">{marketStats.totalTransactions}</Typography>
                    </Grid>
                    <Grid item xs={12} sm={6} md={3}>
                        <Typography variant="subtitle1">Total Credits Traded</Typography>
                        <Typography variant="h6">{marketStats.totalCredits}</Typography>
                    </Grid>
                    <Grid item xs={12} sm={6} md={3}>
                        <Typography variant="subtitle1">Average Price</Typography>
                        <Typography variant="h6">${marketStats.averagePrice?.toFixed(2)}</Typography>
                    </Grid>
                    <Grid item xs={12} sm={6} md={3}>
                        <Typography variant="subtitle1">Total Market Value</Typography>
                        <Typography variant="h6">${marketStats.totalValue?.toFixed(2)}</Typography>
                    </Grid>
                </Grid>
            </Paper>

            <Divider sx={{ my: 4 }} />

            <Typography variant="h5" gutterBottom>Available Carbon Credits</Typography>
            <Grid container spacing={3}>
                {sellers.length === 0 ? (
                    <Box sx={{ width: '100%', textAlign: 'center', py: 4 }}>
                        <Typography variant="h6">
                            No carbon credits available at the moment
                        </Typography>
                    </Box>
                ) : (
                    sellers.map((seller) => (
                        <Grid item xs={12} sm={6} md={4} key={seller._id}>
                            <Card className="market-card" sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
                                <CardContent sx={{ flexGrow: 1 }}>
                                    <Typography variant="h6" gutterBottom>
                                        {seller.userId?.company || seller.companyName}
                                    </Typography>
                                    <Typography>
                                        Industry: {seller.userId?.industry || seller.industry}
                                    </Typography>
                                    <Typography>
                                        Available Credits: {seller.emissionsAvailable}
                                    </Typography>
                                    <Typography>
                                        Price per Credit: ${seller.price}
                                    </Typography>
                                    <Typography>
                                        Due Date: {new Date(seller.dueDate).toLocaleDateString()}
                                    </Typography>
                                    <Button
                                        variant="contained"
                                        color="primary"
                                        fullWidth
                                        sx={{ mt: 2 }}
                                        onClick={() => handlePurchase(seller)}
                                    >
                                        Purchase Credits
                                    </Button>
                                </CardContent>
                            </Card>
                        </Grid>
                    ))
                )}
            </Grid>
            
            <Dialog 
                open={purchaseDialog} 
                onClose={() => {
                    if (!purchaseLoading) {
                        setPurchaseDialog(false);
                        setPurchaseAmount('');
                        setPurchaseError('');
                        setSelectedSeller(null);
                    }
                }}
                fullWidth
                maxWidth="sm"
            >
                <DialogTitle>Purchase Carbon Credits</DialogTitle>
                <DialogContent>
                    {purchaseError && (
                        <Alert severity="error" sx={{ mb: 2 }}>
                            {purchaseError}
                        </Alert>
                    )}
                    <Box sx={{ mb: 2, mt: 1 }}>
                        <Typography variant="subtitle1">
                            Seller: {selectedSeller?.userId?.company || selectedSeller?.companyName}
                        </Typography>
                        <Typography variant="subtitle1">
                            Available Credits: {selectedSeller?.emissionsAvailable}
                        </Typography>
                        <Typography variant="subtitle1">
                            Price per Credit: ${selectedSeller?.price}
                        </Typography>
                    </Box>
                    <TextField
                        fullWidth
                        label="Number of Credits"
                        type="number"
                        value={purchaseAmount}
                        onChange={handlePurchaseAmountChange}
                        inputProps={{
                            min: 1,
                            max: selectedSeller?.emissionsAvailable,
                            step: 1
                        }}
                        disabled={purchaseLoading}
                        sx={{ mt: 2 }}
                    />
                    {purchaseAmount && !isNaN(purchaseAmount) && Number(purchaseAmount) > 0 && (
                        <Typography variant="h6" sx={{ mt: 2, textAlign: 'right' }}>
                            Total Cost: ${(Number(purchaseAmount) * selectedSeller?.price).toFixed(2)}
                        </Typography>
                    )}
                </DialogContent>
                <DialogActions>
                    <Button 
                        onClick={() => {
                            setPurchaseDialog(false);
                            setPurchaseAmount('');
                            setPurchaseError('');
                            setSelectedSeller(null);
                        }}
                        disabled={purchaseLoading}
                    >
                        Cancel
                    </Button>
                    <Button
                        onClick={handleConfirmPurchase}
                        variant="contained"
                        disabled={purchaseLoading || 
                            !purchaseAmount || 
                            isNaN(purchaseAmount) ||
                            Number(purchaseAmount) <= 0 || 
                            Number(purchaseAmount) > selectedSeller?.emissionsAvailable}
                    >
                        {purchaseLoading ? <CircularProgress size={24} /> : 'Confirm Purchase'}
                    </Button>
                </DialogActions>
            </Dialog>
        </Container>
    );
};

export default Market;