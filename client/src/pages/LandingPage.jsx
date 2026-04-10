import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Button,
  Container,
  Grid,
  Typography,
  Card,
  CardContent,
  CardMedia,
  useTheme,
} from '@mui/material';
import {
  Build as BuildIcon,
  DirectionsCar as CarIcon,
  Speed as SpeedIcon,
  Security as SecurityIcon,
  Schedule as ScheduleIcon,
  LocalOffer as OfferIcon,
} from '@mui/icons-material';
import Navbar from '../components/Navbar';
import garageImage from '../Images/garage.jpg';

const features = [
  {
    title: 'Expert Repairs',
    description: 'Professional auto repair services by certified mechanics',
    icon: BuildIcon,
  },
  {
    title: 'Quality Parts',
    description: 'Genuine parts and accessories for all vehicle makes and models',
    icon: CarIcon,
  },
  {
    title: 'Quick Service',
    description: 'Fast and efficient service to get you back on the road',
    icon: SpeedIcon,
  },
  {
    title: 'Secure Storage',
    description: 'Safe and secure storage for your vehicle while in our care',
    icon: SecurityIcon,
  },
  {
    title: 'Easy Scheduling',
    description: 'Convenient online booking system for appointments',
    icon: ScheduleIcon,
  },
  {
    title: 'Best Prices',
    description: 'Competitive pricing and transparent cost estimates',
    icon: OfferIcon,
  },
];

function LandingPage() {
  const navigate = useNavigate();
  const theme = useTheme();

  return (
    <Box>
      <Navbar />
      
      {/* Hero Section */}
      <Box
        sx={{
          bgcolor: 'primary.main',
          pt: 15,
          pb: 8,
          color: 'white',
        }}
        id="home"
      >
        <Container maxWidth="lg">
          <Grid container spacing={4} alignItems="center">
            <Grid item xs={12} md={6}>
              <Typography
                component="h1"
                variant="h2"
                sx={{
                  fontWeight: 700,
                  mb: 2,
                }}
              >
                Professional Auto Care & Repair Services
              </Typography>
              <Typography variant="h5" sx={{ mb: 4, opacity: 0.9 }}>
                Your trusted partner in vehicle maintenance and repair. Experience excellence in automotive care.
              </Typography>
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
                sx={{ color: 'white', borderColor: 'white' }}
                onClick={() => {
                  const element = document.querySelector('#services');
                  element?.scrollIntoView({ behavior: 'smooth' });
                }}
              >
                Learn More
              </Button>
            </Grid>
          </Grid>
        </Container>
      </Box>

      {/* Features Section */}
      <Box sx={{ py: 8 }} id="services">
        <Container maxWidth="lg">
          <Typography
            component="h2"
            variant="h3"
            align="center"
            sx={{ mb: 6, fontWeight: 700 }}
          >
            Our Services
          </Typography>
          <Grid container spacing={4}>
            {features.map((feature) => {
              const Icon = feature.icon;
              return (
                <Grid item xs={12} sm={6} md={4} key={feature.title}>
                  <Card
                    sx={{
                      height: '100%',
                      display: 'flex',
                      flexDirection: 'column',
                      transition: '0.3s',
                      '&:hover': {
                        transform: 'translateY(-8px)',
                        boxShadow: 6,
                      },
                    }}
                  >
                    <Box
                      sx={{
                        p: 2,
                        display: 'flex',
                        justifyContent: 'center',
                        alignItems: 'center',
                      }}
                    >
                      <Icon sx={{ fontSize: 48, color: 'primary.main' }} />
                    </Box>
                    <CardContent sx={{ flexGrow: 1, textAlign: 'center' }}>
                      <Typography gutterBottom variant="h5" component="h3">
                        {feature.title}
                      </Typography>
                      <Typography color="text.secondary">
                        {feature.description}
                      </Typography>
                    </CardContent>
                  </Card>
                </Grid>
              );
            })}
          </Grid>
        </Container>
      </Box>

      {/* About Section */}
      <Box sx={{ py: 8, bgcolor: 'background.paper' }} id="about">
        <Container maxWidth="lg">
          <Grid container spacing={6} alignItems="center">
            <Grid item xs={12} md={6}>
              <Typography variant="h3" gutterBottom sx={{ fontWeight: 700 }}>
                About Us
              </Typography>
              <Typography variant="h6" paragraph color="text.secondary">
                With over 15 years of experience in the automotive industry, we provide top-notch service for all your vehicle needs.
              </Typography>
              <Typography paragraph color="text.secondary">
                Our team of certified mechanics uses state-of-the-art equipment and genuine parts to ensure your vehicle receives the best care possible.
              </Typography>
              <Typography paragraph color="text.secondary">
                We pride ourselves on transparency, reliability, and customer satisfaction, making us the preferred choice for vehicle maintenance and repairs.
              </Typography>
            </Grid>
            <Grid item xs={12} md={6}>
              <Box
                sx={{
                  width: '100%',
                  height: '300px',
                  bgcolor: 'grey.200',
                  borderRadius: 2,
                  boxShadow: 3,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Typography variant="h6" color="text.secondary">
                <img src={garageImage} alt="Local Image" style={{ width: '600px', height: '400px' }} />
                </Typography>
              </Box>
            </Grid>
          </Grid>
        </Container>
      </Box>

      {/* Contact Section */}
      <Box sx={{ py: 8 }} id="contact">
        <Container maxWidth="lg">
          <Typography
            component="h2"
            variant="h3"
            align="center"
            sx={{ mb: 6, fontWeight: 700 }}
          >
            Get in Touch
          </Typography>
          <Grid container spacing={4} justifyContent="center">
            <Grid item xs={12} md={6} textAlign="center">
              <Typography variant="h6" paragraph>
                Ready to experience our professional service?
              </Typography>
              <Typography paragraph color="text.secondary">
                Sign up now to book appointments, track service history, and receive exclusive offers.
              </Typography>
              <Button
                variant="contained"
                size="large"
                onClick={() => navigate('/register')}
                sx={{ mt: 2 }}
              >
                Create Account
              </Button>
            </Grid>
          </Grid>
        </Container>
      </Box>
    </Box>
  );
}

export default LandingPage; 