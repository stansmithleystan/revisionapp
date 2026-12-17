import { LangHome } from '../components/lang/LangHome';
import { CourseContext, EN } from '../lib/course';

export default function Accueil() {
  return (
    <CourseContext.Provider value={EN}>
      <LangHome />
    </CourseContext.Provider>
  );
}
