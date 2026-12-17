import { LangHome } from '../components/lang/LangHome';
import { CourseContext, ES } from '../lib/course';

export default function Accueil() {
  return (
    <CourseContext.Provider value={ES}>
      <LangHome />
    </CourseContext.Provider>
  );
}
