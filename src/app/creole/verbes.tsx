import { LangVerbs } from '../../components/lang/LangVerbs';
import { CourseContext, CR } from '../../lib/course';

export default function Verbes() {
  return (
    <CourseContext.Provider value={CR}>
      <LangVerbs />
    </CourseContext.Provider>
  );
}
