'use client';
export default function MyCard({ course, onClick }) {
  return <button className="course-card" onClick={onClick}><div className="course-card-top"><span className="course-symbol" aria-hidden="true">▤</span><span className="course-code">{course.coursecode}</span></div><h3>{course.coursename}</h3><p>{course.description || 'Files, notes, and links for this course.'}</p><footer><span>{Number(course.file_count || 0) + Number(course.link_count || 0)} resources · {course.department || 'General'}</span><span>{course.is_public ? 'Explore ↗' : 'Private ↗'}</span></footer></button>;
}
