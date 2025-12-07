import React, { useState, useEffect } from 'react';
import {
    Dialog,
    DialogTitle,
    DialogContent,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Paper,
    Typography,
    IconButton,
    Badge
} from '@mui/material';
import ReceiptIcon from '@mui/icons-material/Receipt';
import { useNotification } from '../../context/NotificationContext';

const OrderTracking = () => {
    const [orders, setOrders] = useState([]);
    const [open, setOpen] = useState(false);
    const [activeOrders, setActiveOrders] = useState(0);
    const { addNotification } = useNotification();

    const fetchOrders = async () => {
        try {
            const token = localStorage.getItem('token');
            const userId = JSON.parse(atob(token.split('.')[1])).userId;
            
            const response = await fetch(`http://localhost:4000/transactions/${userId}`, {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            if (response.ok) {
                const data = await response.json();
                setOrders(data);
                const active = data.filter(order => 
                    order.status === 'pending' || order.status === 'accepted'
                ).length;
                setActiveOrders(active);
            }
        } catch (error) {
            addNotification('Failed to fetch orders', 'error');
        }
    };

    useEffect(() => {
        const interval = setInterval(fetchOrders, 30000);
        fetchOrders(); // Initial fetch
        return () => clearInterval(interval);
    }, [fetchOrders]); // Add fetchOrders to dependency array

    const getStatusColor = (status) => {
        switch(status) {
            case 'pending': return '#ff9800';
            case 'accepted': return '#2196f3';
            case 'completed': return '#4caf50';
            case 'cancelled': return '#f44336';
            default: return '#000';
        }
    };

    return (
        <>
            <IconButton color="inherit" onClick={() => setOpen(true)}>
                <Badge badgeContent={activeOrders} color="error">
                    <ReceiptIcon />
                </Badge>
            </IconButton>

            <Dialog open={open} onClose={() => setOpen(false)} maxWidth="md" fullWidth>
                <DialogTitle>My Orders</DialogTitle>
                <DialogContent>
                    <TableContainer component={Paper}>
                        <Table>
                            <TableHead>
                                <TableRow>
                                    <TableCell>Order Date</TableCell>
                                    <TableCell>Credits</TableCell>
                                    <TableCell>Total Price</TableCell>
                                    <TableCell>Status</TableCell>
                                    <TableCell>Last Updated</TableCell>
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {orders.map((order) => (
                                    <TableRow key={order._id}>
                                        <TableCell>
                                            {new Date(order.transactionDate).toLocaleDateString()}
                                        </TableCell>
                                        <TableCell>{order.credits}</TableCell>
                                        <TableCell>${(order.credits * order.price).toFixed(2)}</TableCell>
                                        <TableCell>
                                            <Typography style={{ color: getStatusColor(order.status) }}>
                                                {order.status.toUpperCase()}
                                            </Typography>
                                        </TableCell>
                                        <TableCell>
                                            {new Date(order.lastUpdated).toLocaleString()}
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </TableContainer>
                </DialogContent>
            </Dialog>
        </>
    );
};

export default OrderTracking;