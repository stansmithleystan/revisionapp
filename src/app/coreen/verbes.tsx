import { LangVerbs } from '../../components/lang/LangVerbs';
import { CourseContext, KO } from '../../lib/course';

export default function Verbes() {
  return (
    <CourseContext.Provider value={KO}>
      <LangVerbs />
    </CourseContext.Provider>
  );
}
