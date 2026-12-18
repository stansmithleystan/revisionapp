import { LangHome } from '../components/lang/LangHome';
import { CourseContext, LR } from '../lib/course';

export default function Accueil() {
  return (
    <CourseContext.Provider value={LR}>
      <LangHome />
    </CourseContext.Provider>
  );
}
