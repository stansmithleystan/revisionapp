import { LangVerbs } from '../../components/lang/LangVerbs';
import { CourseContext, PL } from '../../lib/course';

export default function Verbes() {
  return (
    <CourseContext.Provider value={PL}>
      <LangVerbs />
    </CourseContext.Provider>
  );
}
