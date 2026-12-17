import { LangRevision } from '../../components/lang/LangRevision';
import { CourseContext, ES } from '../../lib/course';

export default function Revision() {
  return (
    <CourseContext.Provider value={ES}>
      <LangRevision />
    </CourseContext.Provider>
  );
}
