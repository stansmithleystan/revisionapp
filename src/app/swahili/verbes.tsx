import { LangVerbs } from '../../components/lang/LangVerbs';
import { CourseContext, SW } from '../../lib/course';

export default function Verbes() {
  return (
    <CourseContext.Provider value={SW}>
      <LangVerbs />
    </CourseContext.Provider>
  );
}
