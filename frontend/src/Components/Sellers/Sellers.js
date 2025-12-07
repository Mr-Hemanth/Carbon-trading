import React, { useState } from 'react';
import {
    Container,
    Paper,
    TextField,
    Button,
    Typography,
    Grid,
    Box
} from '@mui/material';
import { useNotification } from '../../context/NotificationContext';

const Sellers = () => {
    const [sellerData, setSellerData] = useState({
        companyName: '',
        emissionsAvailable: '',
        dueDate: '',
        price: '',
        industry: ''
    });
    const { addNotification } = useNotification();

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            // Updated endpoint to match backend
            const response = await fetch('http://localhost:4000/sellers', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                },
                body: JSON.stringify(sellerData)
            });
    
            if (response.ok) {
                addNotification('Credits listed successfully', 'success');
                setSellerData({
                    companyName: '',
                    emissionsAvailable: '',
                    dueDate: '',
                    price: '',
                    industry: ''
                });
            }
        } catch (error) {
            addNotification('Failed to list credits', 'error');
        }
    };

    return (
        <Container maxWidth="md">
            <Paper sx={{ p: 4, mt: 4 }}>
                <Typography variant="h4" gutterBottom>
                    List Carbon Credits for Sale
                </Typography>
                <form onSubmit={handleSubmit}>
                    <Grid container spacing={3}>
                        <Grid item xs={12} sm={6}>
                            <TextField
                                fullWidth
                                label="Company Name"
                                value={sellerData.companyName}
                                onChange={(e) => setSellerData({
                                    ...sellerData,
                                    companyName: e.target.value
                                })}
                                required
                            />
                        </Grid>
                        <Grid item xs={12} sm={6}>
                            <TextField
                                fullWidth
                                label="Available Credits"
                                type="number"
                                value={sellerData.emissionsAvailable}
                                onChange={(e) => setSellerData({
                                    ...sellerData,
                                    emissionsAvailable: e.target.value
                                })}
                                required
                            />
                        </Grid>
                        <Grid item xs={12} sm={6}>
                            <TextField
                                fullWidth
                                label="Due Date"
                                type="date"
                                value={sellerData.dueDate}
                                onChange={(e) => setSellerData({
                                    ...sellerData,
                                    dueDate: e.target.value
                                })}
                                InputLabelProps={{ shrink: true }}
                                required
                            />
                        </Grid>
                        <Grid item xs={12} sm={6}>
                            <TextField
                                fullWidth
                                label="Price per Credit"
                                type="number"
                                value={sellerData.price}
                                onChange={(e) => setSellerData({
                                    ...sellerData,
                                    price: e.target.value
                                })}
                                required
                            />
                        </Grid>
                        <Grid item xs={12}>
                            <TextField
                                fullWidth
                                label="Industry"
                                value={sellerData.industry}
                                onChange={(e) => setSellerData({
                                    ...sellerData,
                                    industry: e.target.value
                                })}
                                required
                            />
                        </Grid>
                        <Grid item xs={12}>
                            <Box sx={{ mt: 2 }}>
                                <Button
                                    type="submit"
                                    variant="contained"
                                    color="primary"
                                    fullWidth
                                >
                                    List Credits
                                </Button>
                            </Box>
                        </Grid>
                    </Grid>
                </form>
            </Paper>
        </Container>
    );
};

export default Sellers;