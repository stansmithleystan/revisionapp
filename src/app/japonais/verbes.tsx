import { LangVerbs } from '../../components/lang/LangVerbs';
import { CourseContext, JA } from '../../lib/course';

export default function Verbes() {
  return (
    <CourseContext.Provider value={JA}>
      <LangVerbs />
    </CourseContext.Provider>
  );
}
