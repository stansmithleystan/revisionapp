import { LangHome } from '../components/lang/LangHome';
import { CourseContext, PL } from '../lib/course';

export default function Accueil() {
  return (
    <CourseContext.Provider value={PL}>
      <LangHome />
    </CourseContext.Provider>
  );
}
