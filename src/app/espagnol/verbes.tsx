import { LangVerbs } from '../../components/lang/LangVerbs';
import { CourseContext, ES } from '../../lib/course';

export default function Verbes() {
  return (
    <CourseContext.Provider value={ES}>
      <LangVerbs />
    </CourseContext.Provider>
  );
}
