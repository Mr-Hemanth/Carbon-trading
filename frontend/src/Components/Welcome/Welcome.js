import React from 'react';
import { 
    Container, 
    Typography, 
    Box, 
    Grid, 
    Card, 
    CardContent, 
    Button,
    useTheme 
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import ShoppingCartIcon from '@mui/icons-material/ShoppingCart';
import StorefrontIcon from '@mui/icons-material/Storefront';
import TimelineIcon from '@mui/icons-material/Timeline';
import EcoIcon from '@mui/icons-material/Eco';
import '../../styles/Welcome.css';

const Welcome = () => {
    const theme = useTheme();
    const navigate = useNavigate();

    const features = [
        {
            icon: <ShoppingCartIcon sx={{ fontSize: 40, color: theme.palette.primary.main }} />,
            title: 'Buy Carbon Credits',
            description: 'Purchase carbon credits from verified sellers to offset your emissions.'
        },
        {
            icon: <StorefrontIcon sx={{ fontSize: 40, color: theme.palette.primary.main }} />,
            title: 'Sell Carbon Credits',
            description: 'List your carbon credits and connect with potential buyers.'
        },
        {
            icon: <TimelineIcon sx={{ fontSize: 40, color: theme.palette.primary.main }} />,
            title: 'Market Analytics',
            description: 'Access real-time market data and trading analytics.'
        },
        {
            icon: <EcoIcon sx={{ fontSize: 40, color: theme.palette.primary.main }} />,
            title: 'Environmental Impact',
            description: 'Track your contribution to reducing carbon emissions.'
        }
    ];

    return (
        <Box sx={{ 
            minHeight: '100vh',
            background: 'linear-gradient(to bottom right, #f8f9fa, #e9ecef)'
        }}>
            <Container>
                <Box sx={{ pt: 8, pb: 6 }}>
                    <Typography
                        variant="h2"
                        align="center"
                        color="primary"
                        gutterBottom
                        sx={{ 
                            fontWeight: 'bold',
                            mb: 4
                        }}
                    >
                        Carbon Trading Platform
                    </Typography>
                    <Typography
                        variant="h5"
                        align="center"
                        color="text.secondary"
                        paragraph
                        sx={{ mb: 6 }}
                    >
                        Join the global effort to reduce carbon emissions through our secure and efficient trading platform.
                    </Typography>
                    <Box sx={{ textAlign: 'center', mb: 8 }}>
                        <Button
                            variant="contained"
                            size="large"
                            onClick={() => navigate('/register')}
                            sx={{ mr: 2 }}
                        >
                            Get Started
                        </Button>
                        <Button
                            variant="outlined"
                            size="large"
                            onClick={() => navigate('/login')}
                        >
                            Login
                        </Button>
                    </Box>
                </Box>

                <Grid container spacing={4} sx={{ mb: 8 }}>
                    {features.map((feature, index) => (
                        <Grid item xs={12} sm={6} md={3} key={index}>
                            <Card 
                                sx={{ 
                                    height: '100%',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    transition: '0.3s',
                                    '&:hover': {
                                        transform: 'translateY(-5px)',
                                        boxShadow: 6
                                    }
                                }}
                            >
                                <CardContent sx={{ flexGrow: 1, textAlign: 'center' }}>
                                    <Box sx={{ mb: 2 }}>
                                        {feature.icon}
                                    </Box>
                                    <Typography gutterBottom variant="h5" component="h2">
                                        {feature.title}
                                    </Typography>
                                    <Typography color="text.secondary">
                                        {feature.description}
                                    </Typography>
                                </CardContent>
                            </Card>
                        </Grid>
                    ))}
                </Grid>

                <Box sx={{ py: 6, textAlign: 'center' }}>
                    <Typography variant="h4" color="primary" gutterBottom>
                        Ready to Make a Difference?
                    </Typography>
                    <Typography variant="body1" color="text.secondary" paragraph>
                        Join our platform today and be part of the solution to climate change.
                    </Typography>
                    <Button
                        variant="contained"
                        size="large"
                        onClick={() => navigate('/register')}
                        sx={{ mt: 2 }}
                    >
                        Join Now
                    </Button>
                </Box>
            </Container>
        </Box>
    );
};

export default Welcome;