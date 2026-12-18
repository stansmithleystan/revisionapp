import { LangHome } from '../components/lang/LangHome';
import { CourseContext, CR } from '../lib/course';

export default function Accueil() {
  return (
    <CourseContext.Provider value={CR}>
      <LangHome />
    </CourseContext.Provider>
  );
}
