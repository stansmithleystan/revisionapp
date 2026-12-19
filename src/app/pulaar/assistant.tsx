import { LangAssistant } from '../../components/lang/LangAssistant';
import { CourseContext, PL } from '../../lib/course';

export default function Assistant() {
  return (
    <CourseContext.Provider value={PL}>
      <LangAssistant />
    </CourseContext.Provider>
  );
}
