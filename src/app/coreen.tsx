import { LangHome } from '../components/lang/LangHome';
import { CourseContext, KO } from '../lib/course';

export default function Accueil() {
  return (
    <CourseContext.Provider value={KO}>
      <LangHome />
    </CourseContext.Provider>
  );
}
