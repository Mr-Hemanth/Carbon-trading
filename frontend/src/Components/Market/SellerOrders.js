import React, { useState, useEffect } from 'react';
import {
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Button,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Paper,
    Badge,
    IconButton
} from '@mui/material';
import ShoppingCartIcon from '@mui/icons-material/ShoppingCart';
import { useNotification } from '../../context/NotificationContext';

const SellerOrders = () => {
    const [orders, setOrders] = useState([]);
    const [open, setOpen] = useState(false);
    const [pendingCount, setPendingCount] = useState(0);
    const { addNotification } = useNotification();

    const fetchOrders = async () => {
        try {
            const token = localStorage.getItem('token');
            const sellerId = JSON.parse(atob(token.split('.')[1])).userId;
            
            const response = await fetch(`http://localhost:4000/transactions/${sellerId}`, {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            if (response.ok) {
                const data = await response.json();
                setOrders(data);
                const pending = data.filter(order => order.status === 'pending').length;
                setPendingCount(pending);
            }
        } catch (error) {
            addNotification('Failed to fetch orders', 'error');
        }
    };

    const handleAcceptOrder = async (orderId) => {
        try {
            const token = localStorage.getItem('token');
            const response = await fetch(`http://localhost:4000/transactions/${orderId}/accept`, {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            if (response.ok) {
                addNotification('Order accepted successfully', 'success');
                fetchOrders();
            }
        } catch (error) {
            addNotification('Failed to accept order', 'error');
        }
    };

    useEffect(() => {
        if (open) {
            fetchOrders();
        }
    }, [open, fetchOrders]); // Add fetchOrders to dependency array

    return (
        <>
            <IconButton color="inherit" onClick={() => setOpen(true)}>
                <Badge badgeContent={pendingCount} color="error">
                    <ShoppingCartIcon />
                </Badge>
            </IconButton>

            <Dialog open={open} onClose={() => setOpen(false)} maxWidth="md" fullWidth>
                <DialogTitle>My Orders</DialogTitle>
                <DialogContent>
                    <TableContainer component={Paper}>
                        <Table>
                            <TableHead>
                                <TableRow>
                                    <TableCell>Buyer</TableCell>
                                    <TableCell>Credits</TableCell>
                                    <TableCell>Price per Credit</TableCell>
                                    <TableCell>Total Amount</TableCell>
                                    <TableCell>Status</TableCell>
                                    <TableCell>Action</TableCell>
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {orders.map((order) => (
                                    <TableRow key={order._id}>
                                        <TableCell>{order.buyer?.name || 'Unknown'}</TableCell>
                                        <TableCell>{order.credits}</TableCell>
                                        <TableCell>${order.price}</TableCell>
                                        <TableCell>${(order.credits * order.price).toFixed(2)}</TableCell>
                                        <TableCell>{order.status}</TableCell>
                                        <TableCell>
                                            {order.status === 'pending' && (
                                                <Button
                                                    variant="contained"
                                                    color="primary"
                                                    size="small"
                                                    onClick={() => handleAcceptOrder(order._id)}
                                                >
                                                    Accept
                                                </Button>
                                            )}
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </TableContainer>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setOpen(false)}>Close</Button>
                </DialogActions>
            </Dialog>
        </>
    );
};

export default SellerOrders;