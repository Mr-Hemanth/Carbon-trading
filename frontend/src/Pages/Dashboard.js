import React, { useState, useEffect } from 'react';
import { 
  Typography, 
  Grid, 
  Paper, 
  CircularProgress, 
  Box, 
  Alert, 
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Button,
  Chip,
  Card,
  CardContent,
  Divider,
  Tab,
  Tabs
} from '@mui/material';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { useNavigate, useLocation } from 'react-router-dom';
import { useNotification } from '../context/NotificationContext';

const Dashboard = () => {
  const [userStats, setUserStats] = useState({
    totalCredits: 0,
    pendingTransactions: 0,
    completedTransactions: 0,
    totalValue: 0
  });
  const [priceHistory, setPriceHistory] = useState([]);
  const [pendingOrders, setPendingOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [tabValue, setTabValue] = useState(0);
  const [highlightedTransactionId, setHighlightedTransactionId] = useState(null);
  const [transactionHistory, setTransactionHistory] = useState([]); // Add this line
  const navigate = useNavigate();
  const location = useLocation();
  const { addNotification } = useNotification();

  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042'];

  // Check for transaction ID in URL
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const transactionId = params.get('transactionId');
    
    if (transactionId) {
      setHighlightedTransactionId(transactionId);
      setTabValue(0); // Set tab to pending orders
      console.log('Highlighting transaction:', transactionId);
      
      // Fetch the specific transaction if it's not in our list
      const fetchSpecificTransaction = async () => {
        try {
          const token = localStorage.getItem('token');
          if (!token) return;
          
          const response = await fetch(`http://localhost:4000/transactions/${transactionId}`, {
            headers: { 
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json'
            }
          });
          
          if (response.ok) {
            const transaction = await response.json();
            console.log('Fetched transaction:', transaction);
            setPendingOrders(prevOrders => {
              // Check if this transaction is already in the list
              const exists = prevOrders.some(order => order._id === transaction._id);
              if (!exists) {
                return [...prevOrders, transaction];
              }
              return prevOrders;
            });
          } else {
            console.error('Failed to fetch specific transaction:', await response.text());
          }
        } catch (error) {
          console.error('Error fetching specific transaction:', error);
        }
      };
      
      fetchSpecificTransaction();
    }
  }, [location.search]);

  // Scroll to highlighted transaction
  useEffect(() => {
    if (highlightedTransactionId && !loading) {
      setTimeout(() => {
        const element = document.getElementById(`transaction-${highlightedTransactionId}`);
        if (element) {
          element.scrollIntoView({ behavior: 'smooth', block: 'center' });
        } else {
          console.log('Transaction element not found in DOM');
        }
      }, 500);
    }
  }, [highlightedTransactionId, loading, pendingOrders]);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const token = localStorage.getItem('token');
        const userId = localStorage.getItem('userId');

        // Check if token exists but userId doesn't
        if (token && !userId) {
          try {
            const tokenData = JSON.parse(atob(token.split('.')[1]));
            if (tokenData.userId) {
              localStorage.setItem('userId', tokenData.userId);
              console.log('Extracted and saved userId from token:', tokenData.userId);
            }
          } catch (e) {
            console.error('Failed to extract userId from token:', e);
          }
        }

        // Re-check after potential extraction
        const updatedUserId = localStorage.getItem('userId');
        
        if (!token || !updatedUserId) {
          addNotification('Please login to view dashboard', 'error');
          navigate('/login');
          return;
        }

        console.log('Fetching dashboard with token:', token.substring(0, 10) + '...');
        console.log('User ID:', updatedUserId);

        // Initialize with empty data instead of mock data
        let statsData = { totalCredits: 0, pendingTransactions: 0, completedTransactions: 0, totalValue: 0 };
        let historyData = [];
        let ordersData = [];

        // Fetch user stats with all transaction data
        const statsResponse = await fetch(`http://localhost:4000/user/stats/${updatedUserId}`, {
          headers: { 
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });
        
        console.log('Stats response status:', statsResponse.status);
        if (statsResponse.ok) {
          statsData = await statsResponse.json();
        } else {
          console.error('Failed to fetch stats:', await statsResponse.text());
        }

        // Fetch real-time price history
        const historyResponse = await fetch('http://localhost:4000/transactions/price-history', {
          headers: { 
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });
        
        console.log('History response status:', historyResponse.status);
        if (historyResponse.ok) {
          historyData = await historyResponse.json();
        } else {
          console.error('Failed to fetch history:', await historyResponse.text());
        }

        // In the fetchDashboardData function, update the pending orders fetch:
        try {
          // Change the endpoint to match your backend API structure
          const ordersResponse = await fetch(`http://localhost:4000/transactions/pending`, {
            headers: { 
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json'
            }
          });
          
          console.log('Orders response status:', ordersResponse.status);
          if (ordersResponse.ok) {
            ordersData = await ordersResponse.json();
            // Filter orders that are relevant to the current user
            ordersData = ordersData.filter(order => 
              order.buyerId === updatedUserId || order.sellerId === updatedUserId
            );
          } else {
            console.error('Failed to fetch orders:', await ordersResponse.text());
            ordersData = [];
          }
        } catch (error) {
          console.error('Error fetching pending orders:', error);
          ordersData = [];
        }

        // Update the transaction history fetch
        try {
          const historyResponse = await fetch(`http://localhost:4000/transactions/history`, {
            headers: { 
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json'
            }
          });
          
          if (historyResponse.ok) {
            const historyData = await historyResponse.json();
            // Filter transactions that are relevant to the current user
            const filteredHistory = Array.isArray(historyData) ? 
              historyData.filter(transaction => 
                transaction.buyerId === updatedUserId || transaction.sellerId === updatedUserId
              ) : [];
            setTransactionHistory(filteredHistory);
          } else {
            console.error('Failed to fetch transaction history:', await historyResponse.text());
            setTransactionHistory([]);
          }
        } catch (error) {
          console.error('Error fetching transaction history:', error);
          setTransactionHistory([]);
        }

        // Also update the specific transaction fetch to handle permission issues:
        // For specific transaction
        if (highlightedTransactionId) {
          try {
            // Try with /api prefix
            const specificResponse = await fetch(`http://localhost:4000/api/transactions/${highlightedTransactionId}`, {
              headers: { 
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
              }
            });
            
            if (specificResponse.ok) {
              const specificTransaction = await specificResponse.json();
              if ((specificTransaction.buyerId === updatedUserId || 
                   specificTransaction.sellerId === updatedUserId) && 
                  !ordersData.some(order => order._id === specificTransaction._id)) {
                ordersData.push(specificTransaction);
              }
            } else if (specificResponse.status === 403) {
              console.error('Permission denied to access transaction:', highlightedTransactionId);
              addNotification('You do not have permission to view this transaction', 'error');
              
              // Try fallback without /api prefix
              try {
                const fallbackResponse = await fetch(`http://localhost:4000/transactions/${highlightedTransactionId}`, {
                  headers: { 
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                  }
                });
                
                if (fallbackResponse.ok) {
                  const specificTransaction = await fallbackResponse.json();
                  if ((specificTransaction.buyerId === updatedUserId || 
                       specificTransaction.sellerId === updatedUserId) && 
                      !ordersData.some(order => order._id === specificTransaction._id)) {
                    ordersData.push(specificTransaction);
                  }
                }
              } catch (fallbackError) {
                console.error('Error with fallback fetch for specific transaction:', fallbackError);
              }
            } else {
              console.error('Failed to fetch specific transaction:', await specificResponse.text());
            }
          } catch (error) {
            console.error('Error fetching highlighted transaction:', error);
          }
        }

        setUserStats(statsData);
        setPriceHistory(Array.isArray(historyData) ? historyData : []);
        setPendingOrders(Array.isArray(ordersData) ? ordersData : []);
        setError(null); // Clear any previous errors
        
      } catch (err) {
        console.error('Dashboard data fetch error:', err);
        setError('Failed to load dashboard data. Please try again later.');
        addNotification('Error loading dashboard data', 'error');
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
    
    // Set up event listener for transaction updates
    const handleTransactionUpdate = () => {
      fetchDashboardData();
    };
    
    window.addEventListener('transaction-updated', handleTransactionUpdate);
    window.addEventListener('transaction-created', handleTransactionUpdate);
    
    return () => {
      window.removeEventListener('transaction-updated', handleTransactionUpdate);
      window.removeEventListener('transaction-created', handleTransactionUpdate);
    };
  }, [navigate, addNotification, highlightedTransactionId]);

  // Rest of your component code...

  // Modify the TableRow in the pendingOrders map function
  const renderPendingOrders = () => {
    if (pendingOrders.length === 0) {
      return (
        <Typography variant="body1" sx={{ textAlign: 'center', py: 4, color: 'text.secondary' }}>
          No pending orders
        </Typography>
      );
    }

    return (
      <TableContainer component={Paper} sx={{ mt: 2 }}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Date</TableCell>
              <TableCell>Type</TableCell>
              <TableCell>Credits</TableCell>
              <TableCell>Price</TableCell>
              <TableCell>Total</TableCell>
              <TableCell>Status</TableCell>
              <TableCell>Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {pendingOrders.map((order) => (
              <TableRow 
                key={order._id}
                id={`transaction-${order._id}`}
                sx={{
                  backgroundColor: order._id === highlightedTransactionId ? 'rgba(25, 118, 210, 0.12)' : 'inherit',
                  transition: 'background-color 0.3s'
                }}
              >
                <TableCell>{formatDate(order.createdAt)}</TableCell>
                <TableCell>
                  {order.type || (order.buyerId === localStorage.getItem('userId') ? 'Purchase' : 'Sale')}
                </TableCell>
                <TableCell>{order.credits}</TableCell>
                <TableCell>${order.price}</TableCell>
                <TableCell>${(order.credits * order.price).toFixed(2)}</TableCell>
                <TableCell>
                  <Chip 
                    label={order.status} 
                    color={order.status === 'pending' ? 'warning' : 'success'} 
                    size="small" 
                  />
                </TableCell>
                <TableCell>
                  {order.status === 'pending' && (
                    <Box sx={{ display: 'flex', gap: 1 }}>
                      <Button 
                        variant="contained" 
                        color="primary" 
                        size="small"
                        onClick={() => handleAcceptOrder(order._id)}
                      >
                        Accept
                      </Button>
                      <Button 
                        variant="outlined" 
                        color="error" 
                        size="small"
                        onClick={() => handleRejectOrder(order._id)}
                      >
                        Reject
                      </Button>
                    </Box>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    );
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
        
        // Dispatch event to update other components
        const transactionEvent = new CustomEvent('transaction-updated');
        window.dispatchEvent(transactionEvent);
        
        // Refresh pending orders
        const updatedOrders = pendingOrders.filter(order => order._id !== orderId);
        setPendingOrders(updatedOrders);
      } else {
        const data = await response.json();
        addNotification(data.error || 'Failed to accept order', 'error');
      }
    } catch (error) {
      console.error('Error accepting order:', error);
      addNotification('Failed to process request', 'error');
    }
  };

  const handleRejectOrder = async (orderId) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:4000/transactions/${orderId}/reject`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        addNotification('Order rejected', 'info');
        
        // Dispatch event to update other components
        const transactionEvent = new CustomEvent('transaction-updated');
        window.dispatchEvent(transactionEvent);
        
        // Refresh pending orders
        const updatedOrders = pendingOrders.filter(order => order._id !== orderId);
        setPendingOrders(updatedOrders);
      } else {
        const data = await response.json();
        addNotification(data.error || 'Failed to reject order', 'error');
      }
    } catch (error) {
      console.error('Error rejecting order:', error);
      addNotification('Failed to process request', 'error');
    }
  };

  const handleTabChange = (event, newValue) => {
    setTabValue(newValue);
  };

  const formatDate = (dateString) => {
    const options = { year: 'numeric', month: 'short', day: 'numeric' };
    return new Date(dateString).toLocaleDateString(undefined, options);
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '50vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  if (error) {
    return (
      <Box sx={{ mt: 4, p: 2 }}>
        <Alert severity="error">{error}</Alert>
      </Box>
    );
  }

  // Data for pie chart
  const pieData = [
    { name: 'Available Credits', value: userStats.totalCredits || 0 },
    { name: 'Pending', value: userStats.pendingTransactions || 0 },
    { name: 'Completed', value: userStats.completedTransactions || 0 }
  ];

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" gutterBottom>Dashboard</Typography>
      
      {/* Stats Cards */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} md={6} lg={3}>
          <Paper sx={{ p: 2, height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
            <Typography variant="subtitle1" color="text.secondary">Total Credits</Typography>
            <Typography variant="h4">{userStats.totalCredits || 0}</Typography>
          </Paper>
        </Grid>
        <Grid item xs={12} md={6} lg={3}>
          <Paper sx={{ p: 2, height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
            <Typography variant="subtitle1" color="text.secondary">Pending Transactions</Typography>
            <Typography variant="h4">{userStats.pendingTransactions || 0}</Typography>
          </Paper>
        </Grid>
        <Grid item xs={12} md={6} lg={3}>
          <Paper sx={{ p: 2, height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
            <Typography variant="subtitle1" color="text.secondary">Completed Transactions</Typography>
            <Typography variant="h4">{userStats.completedTransactions || 0}</Typography>
          </Paper>
        </Grid>
        <Grid item xs={12} md={6} lg={3}>
          <Paper sx={{ p: 2, height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
            <Typography variant="subtitle1" color="text.secondary">Total Value</Typography>
            <Typography variant="h4">${(userStats.totalValue || 0).toFixed(2)}</Typography>
          </Paper>
        </Grid>
      </Grid>

      {/* Charts Section */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} md={8}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>Price History</Typography>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart
                data={priceHistory}
                margin={{
                  top: 5,
                  right: 30,
                  left: 20,
                  bottom: 5,
                }}
              >
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" tickFormatter={formatDate} />
                <YAxis />
                <Tooltip labelFormatter={formatDate} />
                <Legend />
                <Line type="monotone" dataKey="price" stroke="#8884d8" activeDot={{ r: 8 }} />
              </LineChart>
            </ResponsiveContainer>
          </Paper>
        </Grid>
        <Grid item xs={12} md={4}>
          <Paper sx={{ p: 3, height: '100%', display: 'flex', flexDirection: 'column' }}>
            <Typography variant="h6" gutterBottom>Credits Distribution</Typography>
            <Box sx={{ flexGrow: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                    label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => [`${value} credits`, 'Amount']} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </Box>
          </Paper>
        </Grid>
      </Grid>

      {/* Transactions Section */}
      <Paper sx={{ p: 3 }}>
        <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 2 }}>
          <Tabs value={tabValue} onChange={handleTabChange} aria-label="transaction tabs">
            <Tab label="Pending Orders" />
            <Tab label="Transaction History" />
          </Tabs>
        </Box>

        {tabValue === 0 && (
          <>
            <Typography variant="h6" gutterBottom>Pending Orders</Typography>
            {renderPendingOrders()}
          </>
        )}

        {tabValue === 1 && (
          <>
            <Typography variant="h6" gutterBottom>Transaction History</Typography>
            {transactionHistory.length > 0 ? (
              <TableContainer component={Paper}>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell>Date</TableCell>
                      <TableCell>Type</TableCell>
                      <TableCell>Credits</TableCell>
                      <TableCell>Price</TableCell>
                      <TableCell>Total</TableCell>
                      <TableCell>Status</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {transactionHistory.map((transaction) => (
                      <TableRow key={transaction._id}>
                        <TableCell>{formatDate(transaction.createdAt)}</TableCell>
                        <TableCell>{transaction.type}</TableCell>
                        <TableCell>{transaction.credits}</TableCell>
                        <TableCell>${transaction.price}</TableCell>
                        <TableCell>${(transaction.credits * transaction.price).toFixed(2)}</TableCell>
                        <TableCell>
                          <Chip 
                            label={transaction.status} 
                            color={
                              transaction.status === 'completed' ? 'success' : 
                              transaction.status === 'rejected' ? 'error' : 'warning'
                            } 
                            size="small" 
                          />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            ) : (
              <Typography variant="body1" sx={{ textAlign: 'center', py: 4, color: 'text.secondary' }}>
                No transaction history available
              </Typography>
            )}
          </>
        )}
      </Paper>
    </Box>
  );
};

export default Dashboard;