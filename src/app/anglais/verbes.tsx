import { LangVerbs } from '../../components/lang/LangVerbs';
import { CourseContext, EN } from '../../lib/course';

export default function Verbes() {
  return (
    <CourseContext.Provider value={EN}>
      <LangVerbs />
    </CourseContext.Provider>
  );
}
