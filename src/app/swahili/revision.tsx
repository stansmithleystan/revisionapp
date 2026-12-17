import { LangRevision } from '../../components/lang/LangRevision';
import { CourseContext, SW } from '../../lib/course';

export default function Revision() {
  return (
    <CourseContext.Provider value={SW}>
      <LangRevision />
    </CourseContext.Provider>
  );
}
