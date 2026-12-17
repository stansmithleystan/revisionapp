import { LangHome } from '../components/lang/LangHome';
import { CourseContext, JA } from '../lib/course';

export default function Accueil() {
  return (
    <CourseContext.Provider value={JA}>
      <LangHome />
    </CourseContext.Provider>
  );
}
