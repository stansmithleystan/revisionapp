import { LangRevision } from '../../components/lang/LangRevision';
import { CourseContext, KO } from '../../lib/course';

export default function Revision() {
  return (
    <CourseContext.Provider value={KO}>
      <LangRevision />
    </CourseContext.Provider>
  );
}
