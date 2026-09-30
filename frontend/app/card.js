'use client';
import { Card, CardContent, CardMedia, Typography, CardActionArea, Box } from '@mui/material';
export default function MyCard({ course, onClick }) {
  return <Card sx={{ height: '100%' }}><CardActionArea onClick={onClick} sx={{ height: '100%' }}>{/^https?:\/\//i.test(course.image || '') ? <CardMedia component="img" height="140" image={course.image} alt={course.coursename} /> : <Box sx={{ height: 100, bgcolor: '#e8eefc', display: 'grid', placeItems: 'center' }}><Typography variant="h4" color="primary">{course.coursecode}</Typography></Box>}<CardContent><Typography variant="h6">{course.coursename}</Typography><Typography color="text.secondary">{course.credits} credits</Typography><Typography sx={{ mt: 1, overflowWrap: 'anywhere' }}>{course.description}</Typography><Typography color="primary" sx={{ mt: 2 }}>Open course & files →</Typography></CardContent></CardActionArea></Card>;
}
