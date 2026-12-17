import { LangHome } from '../components/lang/LangHome';
import { CourseContext, SW } from '../lib/course';

export default function Accueil() {
  return (
    <CourseContext.Provider value={SW}>
      <LangHome />
    </CourseContext.Provider>
  );
}
